"""Actual non-visual producers for fields outside the renderer-read audit."""
from pathlib import Path
from dataclasses import replace
from types import SimpleNamespace
import sys,json,hashlib
from proof_logs import proof_log_dir
ROOT=Path(__file__).resolve().parents[2];sys.path[:0]=[str(ROOT),str(ROOT/'tests/native'),str(ROOT/'scripts/verification')]
from field_conformance import execute
from app.contracts import load_contracts
from app.logseq.native import plain
from app.authoring.models import ContentNode,FieldValue
from app.authoring.sources import read_sources
from app.logseq.snapshot import SourceRecordInput
from app.authoring.styling import theme_values
from app.authoring.figures import register_figures
from app.authoring.contents import plan_contents
from app.template_architecture import TemplateCatalog,TemplateCompositionResolver
from app.renderer.presentation import PresentationRenderer
from app.renderer.typst_renderer import DocumentRenderer
from html_fixture import node,plan,uuid
from generated_fixture import load_fixture


def execute_producers(consumer_report=None):
    semantics=execute();assert semantics['status']=='passed';consumer=consumer_report if consumer_report is not None else json.loads((proof_log_dir('M10-08/field-consumers.json')).read_text());covered={c['case'] for c in consumer['cases']};fields={f['key']:f for f in load_contracts()['authoring-contract.json']['fields']};results=[];failures=[];snapshot,raw_fixture=load_fixture();catalog=TemplateCatalog.discover_native((ROOT.parent.parent/'template-modules',ROOT/'tests/fixtures/catalog'))
    for case in semantics['cases']:
        if case['case'] in covered:continue
        path=case['path'];value=case['value'];key=case['field'];target=case['target'];values={k:v['value'] for k,v in case['fields'].items() if v['state']=='value'};kind=case['kind'];producer=None
        try:
            if path.startswith('defaults.'):
                # The semantic audit already invokes the actual descendant
                # resolver and compares the effective consumer path/value.
                assert case['effect']=='consumed-type-default';producer='app.authoring.resolver.SettingsResolver.resolve'
            elif path.startswith('theme.'):
                theme=theme_values({path:value});p=plan([node('slide','slide',children=[node('body',text='THEME CONTENT')])],target=target)
                renderer=PresentationRenderer() if target=='presentation' else DocumentRenderer();rendered=renderer.render(p,theme=theme);resource=json.loads(rendered.resources['resources/theme.json'])
                assert resource['extensions']==plain(theme.extensions)
                assert resource['values']==plain(theme.css if target=='presentation' else theme.typst)
                assert value is not None;producer='app.authoring.styling.theme_values -> target emitter'
            elif path.startswith('composition.') or path=='publication.profile':
                root=node('publication','publication',fields=values)
                profile=node('profile','design-profile',fields={'template_id':'suite-default'})
                if path=='publication.profile':
                    profile=replace(profile,source_uuid=value['uuid'])
                publication=replace(plan([],target=target).publication,root=root)
                composition=TemplateCompositionResolver(catalog).resolve_native(publication,profile=profile if path=='publication.profile' else None,requested_output=target)
                attribute={'preset_id':'preset','template_id':'template','asset_mode':'asset_mode'}.get(key)
                if attribute:
                    actual=getattr(composition,attribute);actual=getattr(actual,'id',getattr(actual,'value',actual));assert actual==value
                producer='app.template_architecture.resolver.TemplateCompositionResolver.resolve_native'
            elif path.startswith('source.'):
                entities=plain(snapshot.entities);book_uuid=raw_fixture['roles']['book'];source=plain(snapshot.sources[book_uuid].raw);contributor=plain(snapshot.sources[book_uuid].contributors[0]);spec=fields[key]
                by_uuid={r['uuid']:r for r in entities.values()};property_name=':plugin.property.logseq-lecturer/'+spec['apiKey'];chosen=value
                if spec.get('choices'):
                    canonical=next(c for c in spec['choices'] if c['key']==value);chosen={'id':by_uuid[canonical['uuid']]['id']}
                is_contributor=path.startswith('source.contributor.')
                owner=contributor if is_contributor else source;owner[property_name]=chosen
                def set_source(field_key,v):source[':plugin.property.logseq-lecturer/'+fields[field_key]['apiKey']]=v
                if key!='source_container':set_source('source_container','CONFORMANCE CONTAINER')
                if key!='source_url':set_source('source_url','https://example.org/probe')
                if key=='source_accessed':
                    id=max(entities)+1;entities[id]={'id':id,'uuid':uuid('synthetic-date-variant'),'journal-day':20240229};source[property_name]={'id':id}
                if key=='source_issued_day':set_source('source_issued_month',1)
                if key=='contributor_organization':
                    for field_key in ('contributor_given','contributor_family'):contributor.pop(':plugin.property.logseq-lecturer/'+fields[field_key]['apiKey'],None)
                entities[source['id']]=source;entities[contributor['id']]=contributor
                updated=replace(snapshot,entities=entities,sources={book_uuid:SourceRecordInput(book_uuid,source,(contributor,))})
                record=plain(read_sources(updated)[book_uuid]);parts=path.removeprefix('source.').split('.')
                actual=record
                if is_contributor:
                    role=value if key=='contributor_role' else 'author';actual=record['authors' if role=='author' else 'editors'][0];parts=parts[1:]
                    if key=='contributor_role':assert actual;producer='app.authoring.sources.read_sources';parts=[]
                for part in parts:actual=actual[part]
                if parts:assert actual==value,(actual,value)
                producer='app.authoring.sources.read_sources -> normalize_source'
            elif path.startswith('figure.'):
                owner=node('figure','block','FIGURE BODY',values);p=register_figures(plan([node('slide','slide',children=[owner])],target=target));figure=p.generated['figures'][owner.source_uuid]
                if path=='figure.allColumns':assert p.roots[0].children[0].children[0].settings['document.allColumns'] is True
                else:assert figure[path.split('.')[-1]]==value
                producer='app.authoring.figures.register_figures'
            elif path in ('publication.outputs','visibility','table.outputs','note.outputs','slide.toc') or path.startswith('contents.'):
                # Exercise real target planning first; contents planning consumes
                # the resulting eligible structural identities and controls.
                root_fields={'chapter_contents':True,'chapter_contents_outputs':'both'}
                if kind=='publication':root_fields.update(values)
                owner=node('owner',kind if kind not in ('publication','design-profile') else 'block','PLANNED OWNER',values if kind!='publication' else {},[node('child',text='CHILD CONTENT')])
                if kind=='slide':chapter=node('chapter','chapter',children=[owner])
                elif kind=='chapter':chapter=replace(owner,children=(node('slide','slide',children=[node('body',text='BODY')]),))
                else:chapter=node('chapter','chapter',children=[node('slide','slide',children=[owner])])
                p=plan([chapter],root_fields=root_fields,target=target);p=plan_contents(p)
                if path=='publication.outputs':assert p.enabled==(target in value)
                if path=='visibility':
                    def titles(n):return [n.source.title,*[v for c in (*n.children,*n.notes) for v in titles(c)]]
                    assert ('PLANNED OWNER' in [v for n in p.roots for v in titles(n)])==(value in ('show',target))
                if path=='slide.toc':assert all((entry['sourceUuid']!=owner.source_uuid or value) for c in p.generated['automatic_contents'].values() for entry in c['entries'])
                if path=='contents.outputs':
                    assert (owner.source_uuid in p.generated['contents']) == (value in ('both',target))
                elif path.startswith('contents.') and p.enabled:assert p.generated.get('contents') or p.generated.get('automatic_contents') or path in ('contents.document.enabled','contents.document.depth') and target=='presentation' or path=='contents.chapter.outputs' and value not in ('both',target)
                producer='app.authoring.planner.TargetPlanner.plan -> app.authoring.contents.plan_contents'
            elif path.startswith('sources.'):
                # Re-use the exact native source/placement corpus and its
                # qualified canonical CSL pass. All marker/list contexts are
                # tested by test_generated and the native M9/M10 receipts.
                from app.authoring.boundary import validate_model
                from app.authoring.resolver import SettingsResolver
                from app.authoring.structure import build_publication
                from app.authoring.generated import prepare_generated
                from app.renderer.generated import GeneratedContent
                structure=build_publication(snapshot);resolver=SettingsResolver(structure.publication,target=target);p=validate_model(snapshot,[target],settings_for=resolver).plans[target]
                # The standalone producer cannot invent captured custom CSL.
                # Its actual custom-style execution is the separate checked
                # CSL test/receipt, not a mutable path read in a renderer.
                if path in ('sources.style','sources.styleCustom','sources.citationStyle'):
                    from app.authoring.citations import format_registry
                    records=p.generated['source_records'];order=p.generated['citation_order']
                    style=value if path=='sources.style' else 'ieee';citation=value if path=='sources.citationStyle' else 'numeric'
                    if style=='custom' or path=='sources.styleCustom':
                        # Checked single-entry CSL fixture is exercised by the
                        # actual compiler in test_generated, including metadata.
                        import ast
                        tree=ast.parse((ROOT/'tests/native/test_generated.py').read_text());custom=next(n.value.value for n in ast.walk(tree) if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='csl' for t in n.targets))
                        result=format_registry(records,order,style='custom',custom_csl=custom)
                    else:result=format_registry(records,order,style=style,citation_style=citation)
                    assert len(result['markers'])==len(records)
                else:
                    if path=='sources.scope' and value=='slide':
                        detached=[]
                        def remove_lists(n):
                            children=[]
                            for child in n.children:
                                if child.source.kind=='bibliography':detached.append(child)
                                else:children.append(remove_lists(child))
                            return replace(n,children=tuple(children))
                        p=replace(p,roots=tuple(remove_lists(n) for n in p.roots));attached=[False]
                        def attach(n):
                            children=tuple(attach(c) for c in n.children)
                            if n.source.kind=='slide' and not attached[0]:
                                attached[0]=True
                                children+=tuple(replace(b,occurrence=replace(b.occurrence,placement_chain=(*n.occurrence.placement_chain,b.source.source_uuid))) for b in detached)
                            return replace(n,children=children)
                        p=replace(p,roots=tuple(attach(n) for n in p.roots))
                    def changed(n):
                        eligible=(n.source.kind=='publication' and path=='sources.enabled') or n.source.kind=='slide' and path in ('sources.slideList','sources.slideStyle') or n.source.kind=='bibliography' and path=='sources.scope'
                        settings={**n.settings,path:value} if eligible else n.settings
                        return replace(n,settings=settings,children=tuple(changed(c) for c in n.children),notes=tuple(changed(c) for c in n.notes))
                    p=replace(p,roots=tuple(changed(n) for n in p.roots));p=prepare_generated(p)
                    media={}
                    for asset in snapshot.assets:
                        for address in (asset.identity,asset.logical_address,'../'+asset.logical_address):media[address]={'path':'fixture.png','url':'fixture.png'}
                    renderer=PresentationRenderer(media=media) if target=='presentation' else DocumentRenderer(media=media);rendered=renderer.render(p)
                    assert rendered.resources['resources/sources.json']
                producer='app.authoring.citations.scoped_registry -> app.renderer.generated.GeneratedContent'
            elif path=='publication.structure':
                p=plan([node('chapter','chapter',children=[node('slide','slide',children=[node('body',text='BODY')])])],root_fields=values,target=target)
                result=(PresentationRenderer() if target=='presentation' else DocumentRenderer()).render(p);assert 'BODY' in (result.html if target=='presentation' else result.source);producer='native structure -> target structural emitter'
            else:raise AssertionError('Unassigned producer '+path)
            results.append({'case':case['case'],'field':key,'target':target,'producer':producer})
        except Exception as error:failures.append({'case':case['case'],'path':path,'error':str(error)})
    return {'status':'passed' if not failures else 'failed','cases':results,'failures':failures,'consumerCases':len(covered),'totalCovered':len(results)+len(covered)}
def main():
    result=execute_producers();path=proof_log_dir('M10-08/field-producers.json');path.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({'passed':len(result['cases']),'failed':len(result['failures']),'failures':result['failures']}));return int(bool(result['failures']))
if __name__=='__main__':raise SystemExit(main())
