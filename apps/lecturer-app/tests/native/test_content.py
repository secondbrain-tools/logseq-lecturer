import hashlib,json,tempfile,unittest
import pytest
from pathlib import Path
from types import SimpleNamespace
from app.authoring.content import ContentParser
from app.authoring.lexing import lex_content,media_addresses
from app.logseq.assets import SnapshotAsset,NativeAssetReader,address_request
from app.logseq.gateway import HostSession
from app.logseq.native import NativeDataError
U='00000000-0000-0000-0000-000000000001';V='00000000-0000-0000-0000-000000000002'
class ContentTests(unittest.TestCase):
    def test_actual_202_native_code_fixture_unwraps_imported_fences(self):
        fixture=json.loads((Path(__file__).parents[1]/'fixtures/logseq2/native-code-2.0.2.json').read_text())
        row=fixture['raw'];parts=self.parser(row).parts(row)
        self.assertEqual(len(parts),1);part=parts[0]
        self.assertEqual(part.language,'python');self.assertNotIn('```',part.text)
        self.assertEqual(part.text.splitlines(),['NATIVE_CODE_1 = 1','NATIVE_CODE_2 = 2','NATIVE_CODE_3 = 3','NATIVE_CODE_4 = 4'])
    def parser(self,row,target=None,assets=(),sources=None):
        entities={1:row}
        if target:entities[target['id']]=target
        return ContentParser(SimpleNamespace(entities=entities,assets=assets,sources=sources or {}))
    def test_fences_inline_code_and_math_protect_literal_image_and_reference_syntax(self):
        text='Start `![literal](missing.png)`\n```python\n![also literal](missing2.png)\n[['+V+']]\n```\n$E=mc^2$ and end'
        tokens=lex_content(text);self.assertEqual(''.join(t.raw for t in tokens),text);self.assertEqual([t.kind for t in tokens].count('code'),2);self.assertEqual(list(media_addresses(text)),[])
        row={'id':1,'uuid':U,'title':text};parts=self.parser(row).parts(row);self.assertEqual([p.kind.value for p in parts],['markdown','code','markdown','code','math','markdown'])
    def test_mixed_parts_keep_order_and_one_node_without_projecting_target_body(self):
        data=b'image';asset=SnapshotAsset('image','assets/one.png','png',hashlib.sha256(data).hexdigest(),data,(U,));row={'id':1,'uuid':U,'title':'Before [['+V+']] after ![caption](../assets/one.png) tail','refs':[{'id':2}]};target={'id':2,'uuid':V,'title':'Private text is not projected by parsing','link':{'id':2}}
        parts=self.parser(row,target,[asset]).parts(row);self.assertEqual([p.kind.value for p in parts],['markdown','reference','markdown','image','markdown']);self.assertEqual(parts[1].text,'');self.assertEqual(parts[3].asset_identity,'image')
        labeled={**row,'title':'[Authored label]([['+V+']])'};self.assertEqual(self.parser(labeled,target).parts(labeled)[0].text,'Authored label')
    def test_native_source_relation_becomes_citation_but_web_links_stay_markdown(self):
        row={'id':1,'uuid':U,'title':'[['+V+']] [web](https://example.org)','refs':[{'id':2}]};target={'id':2,'uuid':V,'title':'Source'}
        parts=self.parser(row,target,sources={V:object()}).parts(row);self.assertEqual(parts[0].kind.value,'citation');self.assertEqual(parts[-1].text,'[web](https://example.org)')
    def test_self_and_cycle_embeds_reject_before_any_traversal(self):
        for target in [1,2]:
            row={'id':1,'uuid':U,'title':'Embed','link':{'id':target}}
            with self.assertRaisesRegex(NativeDataError,'NATIVE_EMBED_UNSUPPORTED'):self.parser(row).parts(row)
        row={'id':1,'uuid':U,'title':'[['+U+']]','refs':[{'id':1}]};self.assertEqual(self.parser(row).parts(row)[0].target_uuid,U)
    def test_asset_acquisition_does_not_read_markdown_images_inside_code(self):
        with tempfile.TemporaryDirectory() as directory:
            row={'id':1,'uuid':U,'title':'```markdown\n![literal](../assets/missing.png)\n```'};session=HostSession('epoch',U,directory,'2.0.2',())
            self.assertEqual(NativeAssetReader()(session,{1:row},{U:()}),())
    def test_drawio_display_arguments_are_excluded_from_asset_capture_and_content(self):
        address='assets/storages/logseq-drawio-plugin/1793027536161.svg'
        data=b'<svg xmlns="http://www.w3.org/2000/svg"/>'
        with tempfile.TemporaryDirectory() as directory:
            path=Path(directory)/address;path.parent.mkdir(parents=True);path.write_bytes(data)
            session=HostSession('epoch',U,directory,'2.0.2',());reader=NativeAssetReader()
            for macro in ('drawio','drawio-puppeteer','drawio_puppeteer'):
                for arguments in ('1793027536161.svg','1793027536161.svg, 480',' 1793027536161.svg , 480, 640 '):
                    with self.subTest(macro=macro,arguments=arguments):
                        row={'id':1,'uuid':U,'title':'{{renderer :'+macro+', '+arguments+'}}'}
                        self.assertEqual(list(media_addresses(row['title'])),[address])
                        metadata=ContentParser(SimpleNamespace(entities={1:row},assets=(),sources={}),metadata_only=True).parts(row)
                        request=address_request(address,U)
                        self.assertEqual(metadata[0].asset_identity,request.identity)
                        assets=reader.capture(session,[request])
                        self.assertEqual((assets[0].logical_address,assets[0].kind,assets[0].data),(address,'svg',data))
                        self.assertEqual(reader(session,{1:row},{U:()}),assets)
                        part=self.parser(row,assets=assets).parts(row)[0]
                        self.assertEqual((part.kind.value,part.asset_identity,part.macro),('diagram',assets[0].identity,macro))
    def test_native_code_and_math_display_metadata_are_authoritative_without_fences(self):
        text='![literal](../assets/missing.png) [['+V+']]'
        row={'id':1,'uuid':U,'title':text,':logseq.property.node/display-type':':code',':logseq.property.code/lang':'python'}
        parts=self.parser(row).parts(row);self.assertEqual(len(parts),1);self.assertEqual((parts[0].kind.value,parts[0].language,parts[0].block,parts[0].text),('code','python',True,text))
        with tempfile.TemporaryDirectory() as directory:
            session=HostSession('epoch',U,directory,'2.0.2',());self.assertEqual(NativeAssetReader()(session,{1:row},{U:()}),())
        row={**row,':logseq.property.node/display-type':':math'}
        part=self.parser(row).parts(row)[0];self.assertEqual((part.kind.value,part.block),('math',True))
if __name__=='__main__':unittest.main()


@pytest.mark.parametrize('level',range(1,7))
def test_native_heading_levels_render_with_rich_inline_content_in_both_outputs(level):
    from html_fixture import node,plan,uuid
    from app.renderer.presentation import PresentationRenderer
    from app.renderer.typst_renderer import DocumentRenderer
    row={'id':1,'uuid':U,'title':'**Native** `heading` [['+uuid('reference')+']] tail',
         ':logseq.property/heading':level,'refs':[{'id':2}]}
    target={'id':2,'uuid':uuid('reference'),'title':'Reference'}
    parts=ContentTests().parser(row,target).parts(row)
    # The synthetic heading prefix must not shift authored source locations.
    assert parts[1].source_range==(0,11)
    heading=node(U,parts=parts)
    html=PresentationRenderer().render(plan([node('slide','slide',children=[heading,node('reference',text='Reference')])])).html
    assert f'<h{level}><strong>Native</strong> <code>heading</code> ' in html
    assert f' tail</h{level}>' in html
    typst=DocumentRenderer().render(plan([heading,node('reference',text='Reference')],target='document')).source
    assert f'#heading(level:{level})[' in typst


@pytest.mark.parametrize('depth',[1,2,3,4,5,6,8])
def test_native_auto_heading_uses_page_depth_and_caps_at_h6(depth):
    from app.renderer.block_renderer import render_parts,render_markdown
    page={'id':100,'uuid':V,'name':'Page'}
    entities={100:page}
    for index in range(1,depth+1):
        entities[index]={'id':index,'uuid':U,'title':'Auto heading','page':{'id':100},
                         'parent':{'id':index-1 if index>1 else 100},':logseq.property/heading':True}
    parser=ContentParser(SimpleNamespace(entities=entities,assets=(),sources={}))
    parts=parser.parts(entities[depth])
    html=render_parts(parts,lambda part,i:None,render_markdown)
    assert html==f'<h{min(depth,6)}>Auto heading</h{min(depth,6)}>'


@pytest.mark.parametrize('value',[None,False,0,7,'3'])
def test_missing_disabled_or_invalid_native_heading_retains_text(value):
    row={'id':1,'uuid':U,'title':'Ordinary text',':logseq.property/heading':value}
    parts=ContentTests().parser(row).parts(row)
    assert len(parts)==1 and parts[0].text=='Ordinary text'


def test_native_heading_does_not_reinterpret_native_code_or_math():
    for display in (':code',':math'):
        row={'id':1,'uuid':U,'title':'literal',':logseq.property/heading':3,
             ':logseq.property.node/display-type':display}
        parts=ContentTests().parser(row).parts(row)
        assert len(parts)==1 and parts[0].kind.value==display[1:] and parts[0].text=='literal'


@pytest.mark.parametrize('level',[1,2,3,4,5,6,True])
def test_native_slide_heading_is_not_nested_inside_template_title(level):
    from app.authoring.models import AuthoringPublication
    from app.authoring.structure import PublicationStructure
    from app.authoring.resolver import SettingsResolver
    from app.authoring.planner import TargetPlanner
    from app.logseq.native import PublicationIdentity
    from app.renderer.presentation import PresentationRenderer
    from html_fixture import node,uuid
    child=node('content',text='Content heading')
    slide=node('slide','slide',text='Slide **title**',children=[child])
    root=node('publication','publication',children=[slide])
    publication=AuthoringPublication(PublicationIdentity(uuid('graph'),root.source_uuid),root,'snapshot','fp')
    rows={}
    def add(n,parent=None):
        row={'id':len(rows)+1,'uuid':n.source_uuid,'title':n.title,
             ':logseq.property/heading':3 if n==child else level}
        if parent is not None:row['parent']={'id':parent}
        rows[row['id']]=row
        for c in n.children:add(c,row['id'])
    add(root)
    snapshot=SimpleNamespace(entities=rows,assets=(),sources={},schema=SimpleNamespace(types={},properties={}))
    structure=PublicationStructure(publication,(),())
    resolver=SettingsResolver(publication,target='presentation')
    planned=TargetPlanner(snapshot,settings_for=resolver).plan(structure,'presentation')
    html=PresentationRenderer().render(planned).html
    assert html.count('<h1')==1
    assert '<h1 class="pub-slide-title">Slide <strong>title</strong></h1>' in html
    assert '<h3>Content heading</h3>' in html


def test_owned_native_svg_with_empty_title_is_captured_and_rendered(tmp_path):
    from app.logseq.target_snapshot import required_assets
    from html_fixture import node,plan
    from app.renderer.presentation import PresentationRenderer
    from app.media.converters import NativeMediaProcessor
    data=b'<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="black"/></svg>'
    row={'id':1,'uuid':U,'title':'',':logseq.property.asset/type':'svg',':logseq.property.asset/checksum':hashlib.sha256(data).hexdigest(),':logseq.property.asset/size':len(data)}
    snapshot=SimpleNamespace(entities={1:row},assets=(),sources={})
    parts=ContentParser(snapshot,metadata_only=True).parts(row)
    assert len(parts)==1 and parts[0].kind.value=='diagram' and parts[0].asset_identity==U
    p=plan([node('slide','slide',children=[node(U,parts=parts)])])
    selection=required_assets(p,snapshot)
    path=tmp_path/'assets'/f'{U}.svg';path.parent.mkdir();path.write_bytes(data)
    reader=NativeAssetReader();session=HostSession('epoch',V,str(tmp_path),'2.0.2',())
    assets=reader.capture(session,selection.requests)
    assert assets[0].data==data and assets[0].native_uuid==U
    direct=reader(session,snapshot.entities,{U:()})[0]
    assert (direct.identity,direct.data,direct.owner_uuids)==(U,data,(U,))
    snapshot.assets=assets
    assert ContentParser(snapshot).parts(row)==parts
    converted=NativeMediaProcessor(tmp_path/'cache').convert(assets[0])
    html=PresentationRenderer(media={U:{'url':'assets/qr.svg','svgBytes':converted.path.read_bytes()}}).render(p).html
    assert '<img class="pub-media" src="assets/qr.svg"' in html
    snapshot.assets=()
    with pytest.raises(NativeDataError,match='ASSET_REFERENCE_UNAVAILABLE'):ContentParser(snapshot).parts(row)
