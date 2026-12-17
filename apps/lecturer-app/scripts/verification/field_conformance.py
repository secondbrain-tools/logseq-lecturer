"""Execute every active field/choice's typed resolution and activation boundary.

This is the semantic half of coverage. Target consumer/visual support must be
attached separately; resolving a value alone never qualifies a renderer.
"""
from pathlib import Path
from uuid import uuid5,NAMESPACE_URL
import json,sys,hashlib
from proof_logs import proof_log_dir
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT))
from app.contracts import load_contracts
from app.contracts.semantics import normalize
from app.logseq.native import plain,PublicationIdentity
from app.authoring.models import ContentNode,ContentPart,FieldValue,AuthoringPublication,Presence
from app.authoring.resolver import SettingsResolver

UUID=lambda key:str(uuid5(NAMESPACE_URL,'publisher.conformance.'+key))

def execute():
    contract=load_contracts()['authoring-contract.json'];fields={f['key']:f for f in contract['fields']};rows=load_contracts()['integration-matrix.json']['entries'];results=[];failures=[]
    def sample(field):
        key=field['key'];path=field['path'];choices=[v['key'] for v in field.get('choices',()) if not v['legacy'] and v['key']!='inherit']
        if choices:return [choices[0]] if field['cardinality']=='many' else choices[0]
        if field['type']=='checkbox':return True
        if field['type']=='number':
            c=field['constraints'];return max(c['min'] if c['min'] is not None else 0,1)
        if field['type']=='node':return {'uuid':UUID('profile'),'tags':list(field['constraints']['nodeTags']) or ['design-profile']}
        if path.startswith('theme.'):
            return 'DejaVu Sans' if path=='theme.font' else '{"probe":{"zero":0,"false":false}}' if path=='theme.extensions' else '8pt' if path in ('theme.spacing','theme.radius') else '#123456'
        validation=field['constraints'].get('validation')
        if validation=='length':return '12pt'
        if validation=='json-artifact-list':return '[]'
        if validation=='json-object':return '{}'
        if 'tracks' in key or path in ('layout.columns','layout.rows'):return '1fr 2fr'
        if path.startswith(('box.','media.')) and path.split('.')[-1] in ('width','height','margin','padding','top','left','bottom','right'):return '12pt'
        if path.startswith('box.'):return '#123456' if path.endswith('background') else '4pt'
        if path.endswith(('gapCustom','position')) and path.startswith('layout.'):return '12pt' if path.endswith('gapCustom') else 'center'
        if path in ('media.shadowCustom',):return '0 2px 4px #123456'
        if path in ('media.borderCustom',):return '1px solid #123456'
        if path in ('code.highlights','code.breakLines'):return '1|2'
        if path in ('code.width','code.max_height'):return '40%'
        if path in ('publication.structure',):return 'outline'
        if path in ('metadata.date','source.accessed'):return '2024-02-29'
        if path in ('browser.url','source.url'):return 'https://example.org/probe'
        if path in ('source.doi',):return '10.1000/probe'
        if path in ('source.isbn',):return '9783161484100'
        if path in ('contents.image','contents.chapter.image','sources.styleCustom'):return 'assets/probe.png' if 'image' in path.lower() else 'assets/probe.csl'
        if path in ('composition.template_id',):return 'suite-default'
        if path=='composition.preset':return 'fixture-explainer-preset'
        if path in ('position.css',):return 'position:relative'
        if path=='slide.background':return '#123456'
        if path=='document.language':return 'de'
        if path=='media.blend':return 'multiply'
        return 'probe'
    def value_for(field,value=None):
        raw=sample(field) if value is None else value
        return normalize(plain(field),plain(raw))
    for row in rows:
        spec=fields[row['field']];choice=row.get('choice')
        if spec['semantics']['status'] in ('retired','derived') or row['target'] not in spec['semantics']['targets']:continue
        if choice is not None and next(v for v in spec['choices'] if v['key']==choice)['legacy']:continue
        case=row['acceptance']['case'];assigned={};stack=set()
        def assign(key,value=None):
            if key in stack:return
            stack.add(key);field=fields[key];result=value_for(field,value);assigned[key]=FieldValue(result['state'],result.get('value'))
            satisfy(field['semantics']['activation'])
            if field.get('choices') and result['state']=='value':
                selected=result['value'] if field['cardinality']=='many' else [result['value']]
                for item in field['choices']:
                    if item['key'] in selected:satisfy(item['activation'])
            stack.remove(key)
        def applies_to_target(condition):
            if 'property' in condition:
                return row['target'] in fields[condition['property']]['semantics']['targets']
            if 'any' in condition:
                return any(map(applies_to_target, condition['any']))
            return all(map(applies_to_target, condition.get('all', ())))

        def satisfy(condition):
            if 'all' in condition:
                for c in condition['all']:satisfy(c)
            elif 'any' in condition:satisfy(next(filter(applies_to_target, condition['any'])))
            elif 'property' in condition:
                key=condition['property']
                if condition.get('exists') is False:assigned.pop(key,None);return
                if 'equals' in condition:assign(key,condition['equals'])
                elif 'oneOf' in condition:assign(key,condition['oneOf'][0])
                elif 'notOneOf' in condition:
                    candidates=[c['key'] for c in fields[key]['choices'] if not c['legacy'] and c['key'] not in (*condition['notOneOf'],'inherit')];assign(key,candidates[0])
                else:assign(key)
        try:
            raw=[choice] if choice is not None and spec['cardinality']=='many' else choice
            assign(spec['key'],raw)
            kind='publication' if 'publication' in spec['allowedTypes'] else 'block' if 'block' in spec['allowedTypes'] else 'table' if 'table' in spec['allowedTypes'] else spec['allowedTypes'][0]
            if choice is not None:
                c=next(c for c in spec['choices'] if c['key']==choice)
                if 'table' in c.get('kinds',()) and 'table' in spec['allowedTypes']:kind='table'
            root=ContentNode(UUID('root'),'publication','Root',fields=assigned if kind=='publication' else {})
            owner=root if kind=='publication' else ContentNode(UUID('owner'),kind,'Owner',fields=assigned)
            publication=AuthoringPublication(PublicationIdentity(UUID('graph'),root.source_uuid),root,'snapshot','fingerprint')
            resolver=SettingsResolver(publication,target=row['target'],profile=owner if kind=='design-profile' else None)
            result=resolver.resolve(owner,() if kind=='publication' else (root,),content_kinds=spec['semantics']['contentKinds'])
            local=assigned[spec['key']]
            if local.state==Presence.INHERIT:
                assert any(v.field==spec['key'] and v.state=='inherit' for v in result.candidates.get(spec['path'],())), 'inherit not preserved'
                effect='explicit-inherit'
            elif spec['semantics']['assignment'].get('kind')=='spacing':
                assert any(k.startswith(spec['path']+'.') or k==spec['path'] for k in result.values),'spacing not expanded';effect='expanded-sides'
            else:
                assert spec['path'] in result.values, 'inactive: '+repr(plain(result.inactive))
                assert result.values[spec['path']]==local.value, 'shadowed/wrong canonical value'
                effect='resolved-value'
            if spec['path'].startswith('defaults.'):
                child_kind='table' if spec['path'].startswith('defaults.table.') else 'slide' if spec['path'].startswith('defaults.slide.') else 'block'
                child=ContentNode(UUID('default-child'),child_kind,'Default child')
                resolved=resolver.resolve(child,(owner,))
                path={'view':'appearance.view','tone':'appearance.tone','layout':'layout.mode'}[spec['path'].split('.')[-1]]
                assert resolved.values[path]==local.value, 'type default not consumed by child'
                effect='consumed-type-default'
            results.append({'case':case,'field':spec['key'],'target':row['target'],'choice':choice,'kind':kind,'effect':effect,'path':spec['path'],'value':plain(local.value),'fields':{k:{'state':v.state.value,'value':plain(v.value)} for k,v in assigned.items()}})
        except Exception as error:failures.append({'case':case,'error':str(error)})
    return {'status':'passed' if not failures else 'failed','inputFingerprint':load_contracts()['manifest']['inputFingerprint'],'cases':results,'failures':failures,'checks':{'allActiveBoundaries':not failures,'rendererSupportInferred':False}}

def main():
    result=execute();out=proof_log_dir('M10-08');out.mkdir(parents=True,exist_ok=True);(out/'field-semantics.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({'passed':len(result['cases']),'failed':len(result['failures']),'failures':result['failures']}));return 0 if not result['failures'] else 1
if __name__=='__main__':raise SystemExit(main())
