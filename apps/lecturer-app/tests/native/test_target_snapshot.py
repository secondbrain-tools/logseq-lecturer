"""Acquisition variants of exact native rows; not SDK seed or host proof claims."""
import copy,io,tempfile,unittest
from pathlib import Path
from PIL import Image
from generated_fixture import load_fixture
from test_repository import FixtureHost
from app.logseq.gateway import NativeGateway,Endpoint
from app.logseq.repository import NativeRepository
from app.logseq.snapshot import SnapshotAcquirer
from app.logseq.assets import NativeAssetReader
from app.logseq.target_snapshot import TargetSnapshotBuilder
from app.logseq.native import plain
from app.logseq.native import NativeDataError
from app.authoring.diagnostics import PreflightError
from app.contracts import load_contracts
from app.template_architecture import TemplateCatalog,TemplateCompositionResolver
from catalog_roots import PUBLIC_CATALOG

class TargetSnapshotTests(unittest.TestCase):
    def setUp(self):
        snapshot,raw=load_fixture();self.raw=raw;self.identity=snapshot.identity;self.roles=raw['roles'];self.temporary=tempfile.TemporaryDirectory();self.addCleanup(self.temporary.cleanup);self.directory=Path(self.temporary.name)
        self.host=FixtureHost();self.host.graph=self.identity.graph_uuid;self.host.rows=plain(snapshot.entities);self.host.by_uuid={v['uuid']:v for v in self.host.rows.values()}
        self.host.responses['logseq.Editor.getAllTags']=plain(list(snapshot.schema.types.values()));self.host.responses['logseq.Editor.getAllProperties']=plain(list(snapshot.schema.properties.values()));self.host.responses['logseq.App.getCurrentGraph']={'path':str(self.directory)}
        self.gateway=NativeGateway(Endpoint('http://127.0.0.1:1234/api','fixture'),transport=self.host);self.gateway.connect();self.repo=NativeRepository(self.gateway)
        for asset in snapshot.assets:
            path=self.directory/asset.logical_address;path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(asset.data);self.image_path=path
        self.compositions=TemplateCompositionResolver(TemplateCatalog.discover_native(PUBLIC_CATALOG))
        self.fields={v['key']:v for v in load_contracts()['authoring-contract.json']['fields']}
    def choice(self,row,key,choice):
        spec=self.fields[key];uuid=next(v['uuid'] for v in spec['choices'] if v['key']==choice);value={'id':self.host.by_uuid[uuid]['id']};row[':plugin.property.logseq-lecturer/'+spec['apiKey']]=[value] if spec['cardinality']=='many' else value
    def add_choice_field(self,key):
        from html_fixture import uuid

        field = self.fields[key]
        definition = {'id':max(self.host.rows) + 1, 'uuid':uuid(key),
                      'ident':':plugin.property.logseq-lecturer/' + field['apiKey'],
                      'title':field['apiKey'], ':logseq.property/type':'default',
                      'cardinality':':db.cardinality/one'}
        choices = [
            {'id':definition['id'] + index, 'uuid':choice['uuid'], 'title':choice['label'],
             ':logseq.property/created-from-property':{'id':definition['id']}}
            for index, choice in enumerate(field['choices'], start=1)
        ]
        for row in (definition, *choices):
            self.host.rows[row['id']] = row
            self.host.by_uuid[row['uuid']] = row
        self.host.responses['logseq.Editor.getAllProperties'].append(definition)
    def test_header_does_not_touch_invalid_profile_body_or_assets(self):
        root=self.host.by_uuid[self.roles['publication']];root[':plugin.property.logseq-lecturer/logseq_lecturer_design_profile']={'id':999999}
        hidden=self.host.by_uuid[self.roles['hidden']];hidden['link']={'id':hidden['id']};hidden['title']='![Unavailable](../assets/missing.png)'
        header=SnapshotAcquirer(self.repo).acquire_header(self.identity)
        self.assertEqual(header.children,{self.identity.publication_uuid:()});self.assertIsNone(header.profile);self.assertEqual(header.assets,())
    def test_target_visibility_precedes_native_embed_and_asset_validation(self):
        hidden=self.host.by_uuid[self.roles['hidden']];hidden['link']={'id':hidden['id']};hidden['title']='![Unavailable](../assets/missing.png)';self.choice(hidden,'visibility','document')
        result=TargetSnapshotBuilder(self.repo,self.compositions).prepare(self.identity,'presentation')
        self.assertEqual(len(result.plan.generated['citation_order']),7);self.assertEqual(len(result.snapshot.assets),1);self.assertNotIn(hidden['uuid'],result.snapshot.children)
        with self.assertRaisesRegex(PreflightError,'NATIVE_EMBED_UNSUPPORTED'):TargetSnapshotBuilder(self.repo,self.compositions).prepare(self.identity,'document')
    def test_inactive_contents_image_never_requires_bytes(self):
        root=self.host.by_uuid[self.roles['publication']];self.choice(root,'chapter_contents_outputs','document');root[':plugin.property.logseq-lecturer/logseq_lecturer_chapter_contents_image']='../assets/missing-overview.png'
        prepared=TargetSnapshotBuilder(self.repo,self.compositions).prepare(self.identity,'presentation')
        self.assertNotIn(self.roles['chapter1'],prepared.plan.generated['automatic_contents']);self.assertEqual(len(prepared.snapshot.assets),1)
    def test_presentation_modes_never_request_a_retired_image(self):
        self.add_choice_field('chapter_start_mode')
        self.add_choice_field('presentation_contents_mode')
        root = self.host.by_uuid[self.roles['publication']]
        first = self.host.by_uuid[self.roles['chapter1']]
        placed = self.host.by_uuid[self.roles['chapterContents']]
        missing = '../assets/missing-roadmap.png'
        first[':plugin.property.logseq-lecturer/logseq_lecturer_chapter_contents_image'] = missing
        placed[':plugin.property.logseq-lecturer/logseq_lecturer_contents_image'] = missing
        self.choice(root,'chapter_contents_outputs','document')
        self.choice(first,'chapter_start_mode','roadmap')
        self.choice(placed,'contents_outputs','presentation')
        self.choice(placed,'presentation_contents_mode','off')
        builder = TargetSnapshotBuilder(self.repo,self.compositions)
        # Both image fields of a contents list are retired, so no list requests bytes.
        opening = builder.prepare(self.identity,'presentation')
        self.assertIn(self.roles['chapter1'], opening.plan.generated['automatic_contents'])
        self.assertNotIn(missing, opening.aliases)
        self.choice(first,'chapter_start_mode','off')
        inactive = builder.prepare(self.identity,'presentation')
        self.assertNotIn(missing, inactive.aliases)
        self.assertEqual(len(inactive.snapshot.assets),1)
        self.assertFalse(inactive.plan.generated['contents'][self.roles['chapterContents']]['sections'])
        self.choice(placed,'presentation_contents_mode','roadmap')
        shown = builder.prepare(self.identity,'presentation')
        self.assertTrue(shown.plan.generated['contents'][self.roles['chapterContents']]['sections'])
        self.assertNotIn(missing, shown.aliases)
    def test_owned_asset_with_empty_title_is_selected_by_target_preflight(self):
        import hashlib
        row=self.host.by_uuid[self.roles['hidden']];self.choice(row,'visibility','presentation')
        data=b'<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40"/></svg>'
        row.update(title='',refs=[],**{':logseq.property.asset/type':'svg',':logseq.property.asset/checksum':hashlib.sha256(data).hexdigest(),':logseq.property.asset/size':len(data)})
        path=self.directory/'assets'/f'{row["uuid"]}.svg';path.parent.mkdir(exist_ok=True);path.write_bytes(data)
        prepared=TargetSnapshotBuilder(self.repo,self.compositions).prepare(self.identity,'presentation')
        asset=next(a for a in prepared.snapshot.assets if a.identity==row['uuid'])
        self.assertEqual(asset.data,data)
        def parts(node):
            return [*node.source.parts,*(p for child in node.children for p in parts(child))]
        self.assertTrue(any(p.asset_identity==row['uuid'] for root in prepared.plan.roots for p in parts(root)))
    def test_same_address_replacement_during_acquisition_retries_owned_bytes(self):
        image=Image.new('RGB',(3,3),'#a12b56');data=io.BytesIO();image.save(data,format='PNG');replacement=data.getvalue();path=self.image_path
        class Replacing(NativeAssetReader):
            calls=0
            def capture(this,*args,**kwargs):
                result=super().capture(*args,**kwargs);this.calls+=1
                if this.calls==1:path.write_bytes(replacement)
                return result
        reader=Replacing();result=TargetSnapshotBuilder(self.repo,self.compositions,asset_reader=reader,verify_consistency=True).prepare(self.identity,'presentation')
        self.assertGreaterEqual(reader.calls,4);self.assertEqual(result.snapshot.assets[0].data,replacement)

if __name__=='__main__':unittest.main()
