"""Background roles must survive planning, snapshot selection and rendering together."""
from dataclasses import replace
from types import SimpleNamespace
import hashlib
import json
from pathlib import Path

import pytest
from html_fixture import node, plan, uuid
from app.authoring.models import ContentPart, InvalidField, Provenance
from app.authoring.serialization import model_bytes
from app.contracts import load_contracts, ContractError
from app.contracts.extensions import extend_authoring
from app.logseq.native import NativeDataError,plain
from app.logseq.target_snapshot import required_assets
from app.renderer.presentation import PresentationRenderer
from catalog_roots import PUBLIC_CATALOG


def provider(key='background', role='slide-background', kind='image', fields=None, children=()):
    return node(key, role, text='', fields=fields, children=children,
                parts=[ContentPart(kind, 'Background', asset_identity='graph-file:assets/'+key+'.'+('mp4' if kind=='video' else 'png'))])


def test_title_background_is_not_a_cell_or_sequence_step_and_retains_reference_anchor():
    bg=provider(fields={'background_fit':'contain','background_position':'top-right','background_media_opacity':0.35})
    link=node('link',parts=[ContentPart('reference',target_uuid=bg.source_uuid)])
    p=plan([node('slide','slide',fields={'slide_type':'title','slide_layout':'columns','column_tracks':'1fr','sequence_mode':'slides'},children=[bg,link])])
    slide=p.roots[0].children[0]
    assert [c.source.source_uuid for c in slide.children]==[link.source_uuid]
    layer=slide.settings['__background__']
    assert layer['fit']=='contain' and layer['position']=='top-right' and layer['opacity']==0.35
    media={layer['assetIdentity']:{'url':'assets/background.png'}}
    html=PresentationRenderer(media=media).render(p).html
    assert 'pub-slide-title-page' in html and 'pub-slide-background pub-media-background' in html
    assert html.count('src="assets/background.png"')==1
    assert 'href="#'+layer['anchor']+'"' in html and 'id="'+layer['anchor']+'"' in html
    assert 'object-fit:contain;object-position:top right' in html
    assert not any(d['code']=='LAYOUT_TRACK_COUNT' for d in PresentationRenderer(media=media).render(p).diagnostics)
    assert b'background.png' in model_bytes(p)


def test_nested_slide_provider_targets_slide_and_block_provider_targets_direct_parent():
    slide_bg=provider('slide-bg')
    block_bg=provider('block-bg','block-background',kind='video',fields={'background_video_loop':False,'background_video_autoplay':False,'background_media_opacity':0})
    group=node('group','group',children=[slide_bg,block_bg,node('body',text='Readable content')])
    p=plan([node('slide','slide',children=[group])])
    slide=p.roots[0].children[0];parent=slide.children[0]
    assert slide.settings['__background__']['sourceUuid']==slide_bg.source_uuid
    assert parent.settings['__background__']['sourceUuid']==block_bg.source_uuid
    assert len(parent.children)==1
    media={d['assetIdentity']:{'url':'assets/'+d['kind']+'.webm'} for d in (slide.settings['__background__'],parent.settings['__background__'])}
    html=PresentationRenderer(media=media).render(p).html
    assert 'pub-block-background pub-media-background' in html and 'Readable content' in html
    assert 'muted playsinline' in html and 'data-background-autoplay="false"' in html
    assert ' loop' not in html and '<video controls' not in html
    assert 'opacity:0' in html
    selected=required_assets(p,SimpleNamespace(entities={}))
    assert {r.kind for r in selected.requests}=={'png','mp4'}


def test_video_defaults_and_svg_background_use_accepted_media_once():
    for kind in ('video','diagram'):
        p=plan([node('slide','slide',children=[provider(kind=kind)])])
        bg=p.roots[0].children[0].settings['__background__']
        html=PresentationRenderer(media={bg['assetIdentity']:{'url':'assets/exported.'+('webm' if kind=='video' else 'svg')}}).render(p).html
        assert html.count('pub-background-media')==1
        if kind=='video':
            assert ' loop' in html and 'data-background-autoplay="true"' in html
            assert ' autoplay' not in html  # Only the active slide's runtime starts playback.
        else:assert '<img class="pub-background-media"' in html


def test_document_skips_background_before_invalid_media_settings_or_asset_io():
    bg=provider(fields={'background_fit':'not-valid'})
    p=plan([node('slide','slide',children=[bg,node('body')])],target='document')
    assert bg.source_uuid not in p.canonical_occurrences
    assert required_assets(p,SimpleNamespace(entities={})).requests==()
    assert p.roots[0].children[0].children[0].source.title=='body'


def test_hidden_provider_is_ignored_and_multiple_visible_providers_fail():
    hidden=provider('hidden',fields={'visibility':'hidden'})
    p=plan([node('slide','slide',children=[hidden,provider()])])
    assert hidden.source_uuid not in p.canonical_occurrences
    with pytest.raises(NativeDataError,match='BACKGROUND_MULTIPLE_PROVIDERS'):
        plan([node('slide','slide',children=[provider('one'),node('nested','group',children=[provider('two')])])])
    with pytest.raises(NativeDataError,match='BACKGROUND_MULTIPLE_PROVIDERS'):
        plan([node('slide','slide',fields={'slide_background':'#123456'},children=[provider()])])


@pytest.mark.parametrize('parts', [[],[ContentPart('markdown','Text')],
    [ContentPart('image',asset_identity='a'),ContentPart('image',asset_identity='b')],
    [ContentPart('markdown','Text'),ContentPart('image',asset_identity='a')]])
def test_background_requires_one_media_and_does_not_silently_drop_content(parts):
    bg=replace(provider(),parts=tuple(parts))
    with pytest.raises(NativeDataError,match='BACKGROUND_SINGLE_MEDIA_REQUIRED'):
        plan([node('slide','slide',children=[bg])])


def test_invalid_block_target_children_and_note_background_fail_explicitly():
    with pytest.raises(NativeDataError,match='BACKGROUND_TARGET_REQUIRED'):
        plan([node('slide','slide',children=[provider(role='block-background')])])
    with pytest.raises(NativeDataError,match='BACKGROUND_SINGLE_MEDIA_REQUIRED'):
        plan([node('slide','slide',children=[provider(children=[node('lost')])])])
    with pytest.raises(NativeDataError,match='BACKGROUND_IN_NOTE_UNSUPPORTED'):
        plan([node('slide','slide',children=[node('note','output-note',children=[provider()])])])


def test_packaged_revision_is_additive_and_keeps_archived_contracts_and_identities():
    root=Path(__file__).parents[2]/'app/contracts'
    data=(root/'authoring-contract.json').read_bytes();base=json.loads(data)
    extension=json.loads((root/'media-backgrounds-v1.json').read_bytes())
    effective=extend_authoring(base,extension,hashlib.sha256(data).hexdigest())
    active=load_contracts()['authoring-contract.json']
    assert {field['key'] for field in effective['fields']} <= {field['key'] for field in active['fields']}
    assert len(effective['fields'])==len(base['fields'])+5
    assert len(effective['types'])==len(base['types'])+2
    for old in base['fields']:
        current=next(f for f in effective['fields'] if f['key']==old['key'])
        assert current['apiKey']==old['apiKey'] and current['type']==old['type']
        assert plain(current['constraints'])==old['constraints']
        assert set(current['allowedTypes'])-set(old['allowedTypes']) <= {'slide-background','block-background'}
    extension['baseAuthoringSha256']='wrong'
    with pytest.raises(ContractError,match='AUTHORING_EXTENSION_BASE_MISMATCH'):
        extend_authoring(base,extension,hashlib.sha256(data).hexdigest())


def test_native_snapshot_and_generation_capture_attached_background_without_a_path_property(tmp_path):
    from test_target_snapshot import TargetSnapshotTests
    from app.logseq.target_snapshot import TargetSnapshotBuilder
    from app.native_processor import NativeProcessor
    from app.authoring.styling import ExportClock
    from datetime import datetime,timezone
    case=TargetSnapshotTests();case.setUp()
    try:
        schema=case.repo.schema()
        block=plain(schema.types['block'])
        spec=next(t for t in load_contracts()['authoring-contract.json']['types'] if t['key']=='slide-background')
        tag={**block,'id':990001,'uuid':spec['uuid'],'title':'ll.Slide.Background',
             'ident':':plugin.class.logseq-lecturer/lpSlideBackground',
             ':logseq.property.class/extends':[{'id':block['id']}]}
        case.host.rows[tag['id']]=tag;case.host.by_uuid[tag['uuid']]=tag
        # Installing a schema definition requires the same explicit cache refresh as the UI.
        case.repo.schema(refresh=True)
        row=case.host.by_uuid[case.roles['hidden']]
        case.choice(row,'visibility','presentation')
        row['tags']=[{'id':tag['id']}]
        row['title']='![Attached background](../'+str(case.image_path.relative_to(case.directory))+')'
        prepared=TargetSnapshotBuilder(case.repo,case.compositions).prepare(case.identity,'presentation')
        backgrounds=[]
        def visit(n):
            if '__background__' in n.settings:backgrounds.append(n.settings['__background__'])
            for child in n.children:visit(child)
        for root in prepared.plan.roots:visit(root)
        assert len(backgrounds)==1 and backgrounds[0]['sourceUuid']==row['uuid']
        assert any(a.identity==backgrounds[0]['assetIdentity'] for a in prepared.snapshot.assets)
        processor=NativeProcessor(case.repo,tmp_path/'artifacts',template_roots=[PUBLIC_CATALOG])
        exported=processor.export(case.identity,requested=('presentation',),clock=ExportClock(datetime(2026,11,12,tzinfo=timezone.utc),'UTC'))
        path=exported.generation.directory/'presentation/index.html'
        html=path.read_text()
        assert 'pub-slide-background pub-media-background' in html
        assert 'id="'+backgrounds[0]['anchor']+'"' in html
        assert 'Attached background' not in html  # Decorative alt text is not repeated in slide content.
    finally:case.doCleanups()
