"""Exercise actual target emitters after typed per-field resolution.

Reads establish the consumer edge, not visual qualification; the checked native
browser/PDF receipts qualify the corresponding rendering families separately.
"""
from pathlib import Path
from collections.abc import Mapping
from dataclasses import replace
import sys,json,hashlib
from proof_logs import proof_log_dir
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT));sys.path.insert(0,str(ROOT/'tests/native'));sys.path.insert(0,str(ROOT/'scripts/verification'))
from field_conformance import execute
from html_fixture import node,plan,uuid
from app.authoring.models import ContentPart,FieldValue
from app.authoring.figures import register_figures
from app.authoring.contents import plan_contents
from app.renderer.presentation import PresentationRenderer
from app.renderer.typst_renderer import DocumentRenderer
from app.renderer.browser import browser_pane
from app.authoring.serialization import model_bytes

SVG=b'<svg xmlns="http://www.w3.org/2000/svg"><g data-cell-id="0"><g data-cell-id="one"><rect width="40" height="30"/></g><g data-cell-id="two"><rect width="20" height="10"/></g></g></svg>'
class Observed(Mapping):
    def __init__(self,values,reads):self.values=values;self.reads=reads
    def __iter__(self):return iter(self.values)
    def __len__(self):return len(self.values)
    def __getitem__(self,key):return self.values[key]
    def get(self,key,default=None):self.reads.add(key);return self.values.get(key,default)
    def __contains__(self,key):self.reads.add(key);return key in self.values

def execute_consumers():
    semantics=execute();assert semantics['status']=='passed';results=[];failures=[]
    excluded=('source.','composition.','defaults.','theme.','sources.','contents.')
    special={'table.outputs','slide.toc','figure.caption','figure.label','figure.reference','visibility','note.outputs','publication.profile','publication.outputs','publication.structure','figure.allColumns'}
    media={'image':{'url':'image.png','path':'image.png'},'video':{'url':'video.webm','path':'poster.png'},'diagram':{'url':'diagram.svg','path':'diagram.svg','svgBytes':SVG}}
    parts=(ContentPart('markdown','CONSUMER TEXT'),ContentPart('code','LINE_ONE\nLINE_TWO\nLINE_THREE',language='python',block=True),ContentPart('image','IMAGE',asset_identity='image'),ContentPart('video','VIDEO',asset_identity='video'),ContentPart('diagram','DIAGRAM',asset_identity='diagram'))
    for case in semantics['cases']:
        path=case['path'];target=case['target']
        if path.startswith(excluded) or path in special:continue
        fields={k:v['value'] for k,v in case['fields'].items() if v['state']=='value'};kind=case['kind'];owner_id='owner';reads=set()
        fields.update({k:v for k,v in {'publication_date':'2024-02-29','date_label':'Probe date','reveal_custom':'probe','shared_layout_gap_custom':'12pt','document_layout_gap_custom':'12pt','layout_gap_custom':'12pt','media_shadow_custom':'0 2px 4px #123456','media_border_custom':'1px solid #123456','slide_background':'#123456','table_image_position':'right'}.items() if k not in fields})
        if path=='layout.position':kind='slide'
        try:
            children=[node('child-one',text='CHILD ONE'),node('child-two',text='CHILD TWO')]
            if kind=='table':children=[node('row-a','group','ROW A',children=children),node('row-b','group','ROW B',children=[node('cell-c',text='CELL C'),node('cell-d',text='CELL D')])]
            owner=node(owner_id,kind,'CONSUMER OWNER',fields,children,parts=parts if kind not in ('table','slide','chapter','publication') else None)
            slide=owner if kind=='slide' else node('slide','slide',children=[owner])
            chapter=owner if kind=='chapter' else node('chapter','chapter',children=[slide])
            if kind=='chapter':chapter=replace(chapter,children=(node('slide','slide',children=children),))
            if kind=='publication':p=plan([node('chapter','chapter',children=[node('slide','slide',children=children)])],root_fields=fields,target=target)
            else:p=plan([chapter],target=target)
            def observe(n):
                object.__setattr__(n,'settings',Observed(n.settings,reads))
                for c in (*n.children,*n.notes):observe(c)
            for n in p.roots:observe(n)
            p=register_figures(p)
            for n in p.roots:observe(n)
            p=plan_contents(p)
            for n in p.roots:observe(n)
            renderer=PresentationRenderer(media=media,browser_renderer=browser_pane) if target=='presentation' else DocumentRenderer(media=media)
            result=renderer.render(p);source=result.html if target=='presentation' else result.source
            # Shorthand spacing is consumed through its expanded physical sides.
            consumer_paths=[path+'.'+side for side in ('top','right','bottom','left')] if path in ('box.margin','box.padding') else [path]
            # Date, border and explicit-length values are read through mapping
            # indexing or a validated projected map, not .get(). Their source
            # representation is checked directly here.
            if path=='metadata.date':assert '2024-02-29' in source
            elif path=='layout.gapCustom':assert '12pt' in source
            elif path=='media.border' and target=='document':assert ('stroke:' in source)==(case['value']!='none')
            else:assert any(k in reads for k in consumer_paths),'No target consumer read: '+path
            assert 'CHILD ONE' in source and 'CHILD TWO' in source,'Content missing'
            results.append({'case':case['case'],'path':path,'target':target,'reads':consumer_paths,'sourceSha256':hashlib.sha256(source.encode()).hexdigest(),'diagnostics':list(result.diagnostics)})
        except Exception as error:failures.append({'case':case['case'],'path':path,'error':str(error)})
    return {'status':'passed' if not failures else 'failed','cases':results,'failures':failures,'qualificationScope':'Consumer execution only; native visual receipts remain mandatory.'}

def main():
    result=execute_consumers();out=proof_log_dir('M10-08');out.mkdir(parents=True,exist_ok=True);(out/'field-consumers.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({'passed':len(result['cases']),'failed':len(result['failures']),'failures':result['failures']}));return int(bool(result['failures']))
if __name__=='__main__':raise SystemExit(main())
