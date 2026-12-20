"""Regression budgets use real native fixtures, gateway fences and production exports."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime,timezone,timedelta
from pathlib import Path
import re
from threading import Event
from types import SimpleNamespace
from unittest.mock import Mock, patch
from urllib.request import urlopen
import pytest
from app.logseq.gateway import NativeGateway,Endpoint,GatewayError
from app.logseq.selection import NativeSelection
from app.logseq.snapshot import SnapshotAcquirer
from app.logseq.target_snapshot import TargetSnapshotBuilder
from app.native_processor import NativeProcessor
from app.config import YamlConfig
from app.state import AppState
from app.gui import PresentationApp
from app.ui.live_server_ui import LiveServerUI
from app.ui.ui_calls import UiCalls
from app.authoring.styling import ExportClock
from app.performance import ContentCache,ObservedMetadata,export_progress,timed_step,report_progress
from app.ui.background_loader import BackgroundLoader
from app.watcher.page_monitor import DependencyProbe
from test_gateway import Host
import test_selection as selection_fixture
import test_target_snapshot as target_fixture
from catalog_roots import PUBLIC_CATALOG

ROOT=Path(__file__).parents[2]


@pytest.fixture
def native_case():
    case=target_fixture.TargetSnapshotTests();case.setUp()
    try:yield case
    finally:case.doCleanups()


def test_selection_loads_schema_once_and_stays_within_budget():
    case=selection_fixture.SelectionTests();case.setUp()
    try:
        before=case.gateway.request_count
        with patch.object(case.repo,'schema',wraps=case.repo.schema) as schema:
            selection=NativeSelection(case.repo).refresh()
        assert len(selection.options)==5 and schema.call_count==1
        assert case.gateway.request_count-before<=20
        with patch.object(case.gateway,'_transport',side_effect=AssertionError('filter performed IO')):
            assert selection.publications('presentation',validate=False)
    finally:case.doCleanups()


def test_custom_subclasses_remain_discoverable_without_publisher_ident():
    case=selection_fixture.SelectionTests();case.setUp()
    try:
        root=case.host.by_uuid[case.host.fixture['roles']['publication']]
        schema=case.repo.schema();parent=schema.types['publication']['id']
        tag={'id':90001,'uuid':'00000000-0000-0000-0000-000000090001','title':'Custom','ident':':user/custom',':logseq.property.class/extends':[{'id':parent}]}
        case.host.rows[tag['id']]=tag;root['tags']=[{'id':tag['id']}]
        case.repo.reload_schema()
        assert root['uuid'] in {v.identity.publication_uuid for v in case.repo.discover()}
    finally:case.doCleanups()


def test_target_uses_two_fresh_passes_and_retries_an_edit(native_case):
    case=native_case;original=SnapshotAcquirer.capture_once;captures=[]
    def capture(acquirer,*args,**kwargs):
        result=original(acquirer,*args,**kwargs);captures.append(result)
        if len(captures)==1:case.host.by_uuid[case.roles['publication']]['title']+=' edited'
        return result
    messages=[]
    with export_progress(messages.append),patch.object(SnapshotAcquirer,'capture_once',capture):
        result=TargetSnapshotBuilder(case.repo,case.compositions,verify_consistency=True).prepare(case.identity,'presentation')
    assert 'presentation: consistency attempt 2/3' in messages
    assert any('read document, properties and references — completed in ' in message for message in messages)
    assert any('read assets (' in message for message in messages)
    assert len(captures)==4 and result.snapshot.attempts==2
    assert captures[-1].snapshot_id!=captures[0].snapshot_id


def test_export_budget_and_unchanged_cache_skip_expensive_work(native_case):
    case=native_case;processor=NativeProcessor(case.repo,case.directory/'artifacts',template_roots=[PUBLIC_CATALOG])
    clock=ExportClock(datetime(2026,11,9,tzinfo=timezone.utc),'UTC');before=case.gateway.request_count
    first=processor.export(case.identity,requested=('presentation',),clock=clock)
    assert case.gateway.request_count-before<=160
    # UiCalls constructs a new processor for each action, sharing only pure cache products.
    processor=NativeProcessor(case.repo,case.directory/'artifacts',template_roots=[PUBLIC_CATALOG],build_cache=processor.build_cache)
    with patch.object(processor,'_media',side_effect=AssertionError('converted unchanged media')),patch.object(processor,'_payload',side_effect=AssertionError('rendered unchanged target')),patch('app.compiler_process.compile_bounded',side_effect=AssertionError('compiled unchanged bibliography')):
        second=processor.export(case.identity,requested=('presentation',),changed_only=True,clock=clock)
    assert second.generation.directory==first.generation.directory
    assert second.job.id!=first.job.id
    assert second.desired_fingerprints==first.desired_fingerprints
    assert second.job.data['snapshotId']!=first.job.data['snapshotId']
    with patch.object(processor,'_media',wraps=processor._media) as media:
        later=processor.export(case.identity,requested=('presentation',),changed_only=True,clock=ExportClock(clock.timestamp+timedelta(days=1),'UTC'))
        assert media.call_count==2
    assert later.desired_fingerprints!=first.desired_fingerprints


def test_probe_budget_no_export_work_and_invalid_dependency_repair(native_case):
    case=native_case;processor=NativeProcessor(case.repo,case.directory/'artifacts',template_roots=[PUBLIC_CATALOG]);probe=DependencyProbe(processor)
    before=case.gateway.request_count
    with patch.object(TargetSnapshotBuilder,'prepare',side_effect=AssertionError('prepared an export')),patch('app.compiler_process.compile_bounded',side_effect=AssertionError('compiled while polling')):
        first=probe.capture(case.identity)
        assert case.gateway.request_count-before<=30
        assert probe.capture(case.identity)==first
        row=case.host.by_uuid[case.roles['publication']]
        row[':plugin.property.logseq-lecturer/logseq_lecturer_design_profile']={'id':999999}
        invalid=probe.capture(case.identity);assert invalid!=first
        case.host.rows[999999]={'id':999999,'uuid':'00000000-0000-0000-0000-000000099999','title':'Repair'}
        assert probe.capture(case.identity)!=invalid


def test_inflight_calls_share_only_their_epoch_and_never_cache_completed_reads():
    host=Host();entered=Event();release=Event()
    def transport(endpoint,method,args):
        if method=='logseq.Editor.getPage':entered.set();assert release.wait(2)
        return host(endpoint,method,args)
    gateway=NativeGateway(Endpoint('http://127.0.0.1:1234/api','fixture'),transport=transport);gateway.connect()
    with ThreadPoolExecutor(2) as pool:
        first=pool.submit(gateway.read,'logseq.Editor.getPage',['same']);assert entered.wait(2)
        # Joining happens synchronously at _call, so wait for the second future
        # to enter result() before releasing the owner, without timing sleeps.
        from concurrent.futures import Future
        waiting=Event();original=Future.result
        def result(future,*args,**kwargs):
            if future in gateway._inflight.values():waiting.set()
            return original(future,*args,**kwargs)
        with patch.object(Future,'result',result):
            second=pool.submit(gateway.read,'logseq.Editor.getPage',['same']);assert waiting.wait(2)
            release.set();assert first.result().value==second.result().value
    assert host.calls.count('logseq.Editor.getPage')==1
    gateway.read('logseq.Editor.getPage',['same']);assert host.calls.count('logseq.Editor.getPage')==2
    old=gateway.session;gateway.connect()
    with pytest.raises(GatewayError,match='NATIVE_SESSION_STALE'):gateway.read('logseq.Editor.getPage',['same'],session=old)


def test_background_delivery_discards_reordered_reconnected_and_closed_results():
    scheduled=[];session=['epoch1'];accepted=[];failed=[]
    loader=BackgroundLoader(lambda delay,callback:scheduled.append(callback),lambda:session[0])
    # Queue deterministic completions to exercise the same main-thread delivery.
    loader.revision=2
    loader.results.put((1,'epoch1',accepted.append,failed.append,(True,'old')))
    loader.results.put((2,'epoch1',accepted.append,failed.append,(True,'new')))
    loader._drain();assert accepted==['new']

    session[0]='epoch2'
    loader.results.put((2,'epoch1',accepted.append,failed.append,(True,'old graph')))
    loader._drain();assert accepted==['new']
    loader.results.put((2,'epoch2',accepted.append,failed.append,(False,ValueError('failed'))))
    loader._drain();assert len(failed)==1
    loader.close();loader.results.put((3,'epoch2',accepted.append,failed.append,(True,'closed')))
    loader._drain();assert accepted==['new']


def test_background_load_keeps_dispatcher_responsive_and_delivers_on_owner_thread():
    from threading import get_ident
    owner=get_ident();entered=Event();release=Event();accepted=[]
    loader=BackgroundLoader(lambda *_:None,lambda:'epoch')
    def load():
        assert get_ident()!=owner;entered.set();assert release.wait(2)
        return 'result'
    def accept(value):
        assert get_ident()==owner;accepted.append(value)
    loader.submit('epoch',load,accept,lambda error:pytest.fail(str(error)))
    assert entered.wait(2)
    loader._drain();assert accepted==[]
    release.set()
    # Block only the test's queue receive, never the UI dispatcher.
    completion=loader.results.get(timeout=2);loader.results.put(completion)
    loader._drain();assert accepted==['result'];loader.close()


def test_cache_is_bounded():
    cache=ContentCache(max_entries=2,max_bytes=4)
    cache.put('a',b'aa',size=2);cache.put('b',b'bb',size=2);assert cache.get('a')==b'aa'
    cache.put('c',b'cc',size=2);assert cache.get('b') is None
    cache.put('large',b'xxxxx',size=5);assert cache.get('large') is None


def test_dynamic_template_metadata_reads_keep_volatile_values_in_cache_identity():
    from jinja2 import Environment
    metadata=ObservedMetadata({'date':'2026-11-09','exportTimestamp':'instant'})
    env=Environment()
    assert env.from_string('{{ metadata.date }}').render(metadata=metadata)=='2026-11-09'
    assert metadata.reads=={'date'}
    assert env.from_string('{{ metadata[key] }}').render(metadata=metadata,key='exportTimestamp')=='instant'
    assert 'exportTimestamp' in metadata.reads
    metadata.reads.clear()
    env.from_string('{% for key,value in metadata.items() %}{{ value }}{% endfor %}').render(metadata=metadata)
    assert metadata.reads=={'date','exportTimestamp'}


def test_changed_source_assets_and_renderer_invalidate_cached_targets(native_case):
    from PIL import Image
    import os
    case=native_case;processor=NativeProcessor(case.repo,case.directory/'artifacts',template_roots=[PUBLIC_CATALOG])
    clock=ExportClock(datetime(2026,11,9,tzinfo=timezone.utc),'UTC')
    first=processor.export(case.identity,requested=('presentation',),clock=clock)
    case.host.by_uuid[case.roles['book']]['title']+=' changed source'
    second=processor.export(case.identity,requested=('presentation',),changed_only=True,clock=clock)
    assert second.desired_fingerprints!=first.desired_fingerprints
    before=case.image_path.stat();Image.new('RGB',(5,5),'red').save(case.image_path,format='PNG')
    os.utime(case.image_path,ns=(before.st_atime_ns,before.st_mtime_ns))
    third=processor.export(case.identity,requested=('presentation',),changed_only=True,clock=clock)
    assert third.desired_fingerprints!=second.desired_fingerprints
    with patch('app.native_processor.implementation_digest',return_value='changed-renderer'),patch.object(processor,'_media',wraps=processor._media) as media:
        processor.export(case.identity,requested=('presentation',),changed_only=True,clock=clock)
        assert media.call_count==2


def test_shared_cache_does_not_reuse_runtime_paths_across_output_roots(native_case):
    case=native_case;cache=ContentCache();clock=ExportClock(datetime(2026,11,9,tzinfo=timezone.utc),'UTC')
    first=NativeProcessor(case.repo,case.directory/'first/artifacts',template_roots=[PUBLIC_CATALOG],build_cache=cache)
    first.export(case.identity,requested=('presentation',),clock=clock)
    other=NativeProcessor(case.repo,case.directory/'other/artifacts',template_roots=[PUBLIC_CATALOG],build_cache=cache)
    with patch.object(other,'_media',wraps=other._media) as media:
        result=other.export(case.identity,requested=('presentation',),clock=clock)
        assert media.call_count==2
    spec=next(d['sha256'] for d in result.generation.manifest['targets']['presentation']['inputs'] if d['identity']=='native-runtime-spec')
    assert other.sessions.specs.get(spec)['schemaVersion']==1


def test_read_pass_reuses_entities_but_next_pass_observes_new_bytes(native_case):
    case=native_case;session=case.gateway.session
    uuid=case.roles['publication'];root=case.host.by_uuid[uuid]
    with case.repo.read_pass(session):
        first=case.repo.pull_uuids([uuid])[uuid]
        with patch.object(case.repo,'_rows',side_effect=AssertionError('duplicate pull')):
            assert case.repo.pull_ids([root['id']])[root['id']]==first
        root['title']+=' new bytes'
    with case.repo.read_pass(session):assert case.repo.pull_uuids([uuid])[uuid]['title']!=first['title']


def test_export_constants_are_read_once_per_job_and_refreshed_on_next_job(native_case):
    from app.native_processor import implementation_digest
    from app.authoring.citations import format_registry
    from app.template_architecture import TemplateCatalog
    case=native_case;processor=NativeProcessor(case.repo,case.directory/'artifacts',template_roots=[PUBLIC_CATALOG])
    clock=ExportClock(datetime(2026,11,9,tzinfo=timezone.utc),'UTC')
    fingerprints=[]
    def capture_digest():
        value=implementation_digest();fingerprints.append(value);return value
    with patch('app.native_processor.implementation_digest',side_effect=capture_digest) as digest,patch('app.authoring.citations.implementation_digest',side_effect=AssertionError('rehashed code in CSL')),patch('app.authoring.citations.format_registry',wraps=format_registry) as registry,patch.object(TemplateCatalog,'discover_native',wraps=TemplateCatalog.discover_native) as catalog:
        first=processor.export(case.identity,requested=('presentation',),changed_only=True,clock=clock)
        assert digest.call_count==1 and catalog.call_count==1
        assert len(registry.call_args_list)==2
        assert all(call.kwargs['implementation']==fingerprints[0] for call in registry.call_args_list)
        case.host.by_uuid[case.roles['publication']]['title']+=' edited'
        second=processor.export(case.identity,requested=('presentation',),changed_only=True,clock=clock)
        assert digest.call_count==2 and catalog.call_count==2
        assert second.generation.directory!=first.generation.directory


def test_normal_ui_export_skips_unchanged_outputs_and_rebuilds_edits(native_case):
    case=native_case
    config=YamlConfig(case.directory/'config.yaml');config.config['templates'].update({'root-directories':[str(PUBLIC_CATALOG)],'only-custom-directories':True})
    config.config['output-filename-max-length']=18
    state=AppState(selected_presentations=[case.identity.key],export_directory=str(case.directory/'output'))
    ui=UiCalls(config,state);ui.gateway=case.gateway;ui.repository=case.repo
    publication=case.host.by_uuid[case.roles['publication']]
    publication['title']='Intro to Graphs'
    progress=[];notify=lambda _,message:progress.append(message)
    steps=[]
    first=ui.generate(notify,steps=steps.append)[0]
    # The step model recognises every step of a real export with slides and PDF, in order
    # (suite-distribution, "Show the progress of a desktop generation").
    assert [step.label for step in steps]==['Reading lecture settings','Loading the exporter','Preparing the slides',
        'Preparing the document','Building the slides','Building the document','Writing the output files','Compiling the PDF']
    graph_folder=re.sub(r'[^a-z0-9]+','-',case.directory.name.lower()).strip('-')
    assert first.build.directory.parent.name==graph_folder
    assert f'Build files: {first.build.directory}' in progress
    pdf=Path(first.build.entrypoints['document'])
    assert pdf.name=='Intro to Graphs.pdf' and pdf.read_bytes().startswith(b'%PDF-')
    with patch('app.native_processor.NativeProcessor._media',side_effect=AssertionError('converted unchanged output')),patch('app.native_processor.NativeProcessor._payload',side_effect=AssertionError('rendered unchanged output')),patch('app.compiler_process.compile_bounded',side_effect=AssertionError('compiled unchanged output')):
        second=ui.generate(notify)[0]
    assert second.generation.directory==first.generation.directory
    assert progress[-1]=='Lecture unchanged'
    publication['title']='Advanced Graph Theory'
    third=ui.generate(notify)[0]
    assert third.generation.pointer['revision'] != second.generation.pointer['revision']
    assert not list((case.directory / 'output/artifacts').rglob('generations'))
    assert third.build.directory==second.build.directory==first.build.directory
    assert Path(third.build.entrypoints['document']).name=='Advanced Graph The.pdf'
    assert not pdf.exists()
    assert progress[-1]=='Lecture committed'


@pytest.mark.parametrize('history', [False, True], ids=['direct', 'history'])
def test_first_preview_generates_html_and_reopening_reuses_it(native_case, history):
    from app.artifacts.publisher import CommittedGeneration

    case = native_case
    config = YamlConfig(case.directory / 'config.yaml')
    config.config['templates'].update({'root-directories': [str(PUBLIC_CATALOG)], 'only-custom-directories': True})
    config.config.setdefault('export', {})['keep-generations'] = history
    state = AppState(
        selected_presentations=[case.identity.key],
        export_directory=str(case.directory / 'output'),
        change_typst_template=True,
    )
    ui = UiCalls(config, state)
    ui.gateway, ui.repository = case.gateway, case.repo
    app = SimpleNamespace(
        uiCalls=ui, yaml_config=config, export_dir=Mock(get=Mock(return_value=state.export_directory)),
        progress=Mock(), log_text=Mock(), _show_problems=Mock(), refresh_artifacts=Mock(),
        show_status=Mock(), _end_opening=Mock(), _show_preview_step=Mock(), _show_run_step=Mock(),
        after=lambda _, action, *args: action(*args),
    )
    app.live_server_ui = LiveServerUI(app, app.export_dir, app.log_text, Mock())
    opened = []

    def open_browser(url):
        with urlopen(url, timeout=5) as response:
            assert response.status == 200 and b'<iframe' in response.read()
        opened.append(url)

    try:
        with patch('app.ui.live_server_ui.webbrowser.open', side_effect=open_browser), \
                patch('app.gui.tk.messagebox.showerror') as show_error, \
                patch.object(ui, 'generate_for_preview', wraps=ui.generate_for_preview) as generate:
            PresentationApp.preview_selected_presentation_window(app, state)
            PresentationApp.preview_selected_presentation_window(app, state)
            assert not show_error.called and not any(
                str(call.args[0]).startswith('Preview failed') for call in app.show_status.call_args_list
            ), app.log_text.insert.call_args_list
            current = ui.artifact_store.publisher.published(case.identity)
            assert isinstance(current, CommittedGeneration) is history
            if history:
                current.directory.chmod(0o755)
                (current.directory / 'presentation').chmod(0o755)
            (current.directory / current.manifest['targets']['presentation']['entrypoint']).unlink()
            if history:
                (current.directory / 'presentation').chmod(0o555)
                current.directory.chmod(0o555)
            PresentationApp.preview_selected_presentation_window(app, state)
            show_error.assert_not_called()
            assert app.show_status.call_args.args[0] == \
                'Preview failed. No generated slides were found. Use Generate and Present.'
            generate.assert_called_once()
            # The real first-Preview export reports its five slide steps to the window.
            assert [call.args[0].label for call in app._show_run_step.call_args_list][-1] == 'Writing the output files'
            assert {call.args[0].steps for call in app._show_run_step.call_args_list} == {5}
        assert ui.artifact_store.publisher.published(case.identity, verify_files=False).pointer == current.pointer
        assert current.manifest['targets']['presentation']['status'] == 'fresh'
        assert current.manifest['targets']['document']['status'] == 'not-generated'
        assert state.change_typst_template is True and state.presentation_only is False
        assert len(opened) == 2 and all('/preview/' in url for url in opened)
        app._end_opening.assert_called_with()
    finally:
        app.live_server_ui.stop_live_server()


def test_progress_reports_failure_duration_and_restores_outer_sink():
    outer=[];inner=[]
    with export_progress(outer.append):
        with pytest.raises(RuntimeError,match='conversion failed'):
            with export_progress(inner.append),patch('app.performance.monotonic',side_effect=[10.0,12.5]):
                with timed_step('Convert media'):
                    raise RuntimeError('conversion failed')
        report_progress('outer export continues')
    report_progress('outside export')
    assert inner==['Convert media — started','Convert media — failed after 2.50 s']
    assert outer==['outer export continues']


def test_default_target_reads_document_and_assets_once(native_case):
    from app.logseq.assets import NativeAssetReader
    case=native_case;messages=[];reader=NativeAssetReader()
    with export_progress(messages.append),patch.object(SnapshotAcquirer,'capture_once',autospec=True,side_effect=SnapshotAcquirer.capture_once) as capture,patch.object(reader,'capture',wraps=reader.capture) as assets:
        prepared=TargetSnapshotBuilder(case.repo,case.compositions,asset_reader=reader).prepare(case.identity,'presentation')
    assert prepared.snapshot.assets
    assert capture.call_count==1 and assets.call_count==1
    assert not any('reread' in message or 'consistency attempt' in message for message in messages)


def test_default_export_does_not_scan_application_files(native_case):
    case=native_case;processor=NativeProcessor(case.repo,case.directory/'artifacts',template_roots=[PUBLIC_CATALOG])
    with patch('app.performance.Path.rglob',side_effect=AssertionError('scanned application files')):
        inputs=processor._export_inputs()
    assert inputs.implementation_sha256=='application-hash-checks-disabled'


def test_schema_cache_refresh_and_connection_change():
    case=selection_fixture.SelectionTests();case.setUp()
    try:
        with patch.object(case.repo,'_read_schema',wraps=case.repo._read_schema) as read:
            initial=case.repo.schema()
            assert case.repo.schema() is initial
            assert read.call_count==1
            tag={'id':90002,'uuid':'00000000-0000-0000-0000-000000090002','title':'New subclass',':logseq.property.class/extends':[{'id':initial.types['publication']['id']}]}
            case.host.rows[tag['id']]=tag
            assert tag['id'] not in case.repo.schema().entities
            assert tag['id'] in case.repo.reload_schema().entities
            assert read.call_count==2
            case.gateway.invalidate();case.gateway.connect()
            assert tag['id'] in case.repo.schema().entities
            assert read.call_count==3
    finally:case.doCleanups()


def test_ui_schema_reload_clears_selection_and_cached_builds(native_case):
    case=native_case;ui=UiCalls(YamlConfig(case.directory/'config.yaml'),AppState())
    ui.gateway=case.gateway;ui.repository=case.repo;ui.selection=object()
    ui.build_cache.put('old','cached')
    schema=ui.reload_schema()
    assert schema is case.repo.schema()
    assert ui.selection is None and ui.build_cache.get('old') is None


def test_native_export_uses_selected_outline_in_both_output_trees(native_case):
    from uuid import uuid4

    case = native_case
    root = case.host.by_uuid[case.roles['publication']]
    page = {'id': 800000, 'uuid': str(uuid4()), 'name': 'engineering', 'title': 'Engineering'}
    parent = {'id': 800001, 'uuid': str(uuid4()), 'title': 'Tools', 'parent': {'id': page['id']}}
    for row in (page, parent):
        case.host.rows[row['id']] = row
        case.host.by_uuid[row['uuid']] = row
    root['parent'] = {'id': parent['id']}
    session = case.gateway.session
    assert case.repo.output_ancestry(root, 1, session=session) == ((parent['uuid'], 'Tools'),)
    block = {**root, 'page': {'id': page['id']}}
    block.pop('name', None)
    assert case.repo.output_ancestry(block, 2, session=session) == ((page['uuid'], 'Engineering'), (parent['uuid'], 'Tools'))

    output = case.directory / 'out'
    processor = NativeProcessor(
        case.repo, output / 'artifacts', template_roots=[PUBLIC_CATALOG], output_directory=output,
        config={'export': {'keep-generations': True}, 'output-layout': {'include-graph-name': False, 'hierarchy-depth': 2}},
    )
    result = processor.export(case.identity, requested=('presentation',))
    path = Path('engineering/tools/m9-native-generated-acceptance')
    assert result.build.directory == output / 'builds' / path
    assert result.generation.directory == output / 'artifacts' / path / 'generations/generation-1'
    assert Path(result.build.entrypoints['presentation']).is_file()
    assert not list((output/'artifacts').glob('[a-f0-9]' * 64))
    # An existing assignment never needs a new ancestor capture.
    with patch.object(case.repo, 'output_ancestry', side_effect=AssertionError('re-read assigned ancestry')):
        unchanged = processor.export(case.identity, requested=('presentation',), changed_only=True)
    assert unchanged.build.directory == result.build.directory
    assert unchanged.generation.directory == result.generation.directory


@pytest.mark.parametrize('layout', [None, {'include-graph-name': 'false'}, {'hierarchy-depth': True}, {'hierarchy-depth': 129}])
def test_bad_output_layout_does_not_create_output(native_case, layout):
    output = native_case.directory / 'invalid'
    with pytest.raises(ValueError, match='OUTPUT_LAYOUT_INVALID'):
        NativeProcessor(native_case.repo, output / 'artifacts', template_roots=(),
                        config={'output-layout': layout}, output_directory=output)
    assert not output.exists()


def test_direct_export_preserves_both_outputs_on_typst_failure_and_repairs_missing_file(native_case):
    import app.native_processor as exporter
    from app.compiler_process import CompilationError

    case = native_case
    output = case.directory / 'output'
    processor = NativeProcessor(case.repo, output / 'artifacts',
                                template_roots=[PUBLIC_CATALOG], output_directory=output)
    original = processor.export(case.identity)
    html = Path(original.build.entrypoints['presentation'])
    pdf = Path(original.build.entrypoints['document'])
    accepted = {path: path.read_bytes() for path in (html, pdf)}
    compile_pdf = exporter.compile_bounded

    def invalid_source(source, **options):
        invalid = source.with_name('invalid.typ')
        invalid.write_text('#assert(false, "direct build test failure")')
        return compile_pdf(invalid, **options)

    publication = case.host.by_uuid[case.roles['publication']]
    publication['title'] = 'Changed combined export'
    with patch.object(exporter, 'compile_bounded', side_effect=invalid_source):
        with pytest.raises(CompilationError, match='TYPST_COMPILE_FAILED'):
            processor.export(case.identity)
    assert {path: path.read_bytes() for path in (html, pdf)} == accepted
    assert processor.publisher.published(case.identity).pointer == original.generation.pointer

    publication['title'] = original.generation.manifest['displayTitle']
    unchanged = processor.export(case.identity)
    assert unchanged.generation.pointer == original.generation.pointer
    original_css = next(dep for dep in original.generation.manifest['targets']['presentation']['dependencies']
                        if dep['path'].endswith('.css'))
    stylesheet = original.build.directory / original_css['path']
    original_bytes = stylesheet.read_bytes()
    stylesheet.unlink()
    repaired = processor.export(case.identity, requested=('presentation',))
    assert stylesheet.read_bytes() == original_bytes
    assert repaired.build.directory == original.build.directory
    assert pdf.read_bytes() == accepted[pdf]
    assert not list((output / 'artifacts').rglob('generations'))


def test_direct_export_reuses_verified_model_and_repairs_a_restored_mtime(tmp_path):
    import hashlib
    import os
    from app.artifacts.filesystem import VerifiedFiles
    from app.template_architecture import PageHeaderSelection
    from app_component_fixture import app_component_fixture, fixture_identity

    backing = tmp_path / 'model.bin'
    size = 17 * 1024 * 1024
    backing.write_bytes(b'A' * size)
    roots = VerifiedFiles()
    directory = tmp_path / 'artifacts'

    with app_component_fixture(directory, 'fixture-simulator', ('Phase',),
                               overlay=(('model/weight-model.bin', backing),)) as (fixture, identity):
        def processor(*, strict=False):
            return NativeProcessor(fixture.repository, directory, template_roots=fixture.template_roots,
                                   catalog=fixture._catalog, output_directory=tmp_path / 'output',
                                   config={'development': {'verify-hashes': strict}}, verified_files=roots)

        requests = {'presentation': PageHeaderSelection(preset='fixture-simulator-preset')}
        def export(runner):
            return runner.export(identity, requested=('presentation',), requests=requests)
        runner = processor()
        initial = export(runner)
        model = next(initial.build.directory.rglob('weight-model.bin'))
        assert model.stat().st_size == size
        assert export(runner).generation.pointer == initial.generation.pointer
        version = model.stat()
        installed_reads = []
        file_digest = hashlib.file_digest

        def trace(stream, algorithm):
            if os.fstat(stream.fileno()).st_ino == version.st_ino:
                installed_reads.append(os.fstat(stream.fileno()).st_size)
            return file_digest(stream, algorithm)

        fixture._fixture_case.host.by_uuid[fixture_identity('slide1-fallback')]['title'] += ' Edited.'
        with patch.object(hashlib, 'file_digest', side_effect=trace):
            edited = export(processor())
            assert edited.build.files_written == 1
            assert model.stat().st_ino == version.st_ino
            assert not installed_reads

            strict = processor(strict=True).publisher
            current = strict.published(identity, verify_files=False)
            strict.validate_target(current.directory, current.manifest, 'presentation')
            assert installed_reads
            installed_reads.clear()

            with model.open('r+b') as stream:
                stream.write(b'B')
            os.utime(model, ns=(version.st_atime_ns, version.st_mtime_ns))
            repaired = export(runner)
            assert repaired.build.files_written == 2  # Repaired model and HTML for the new revision.
            assert installed_reads
            with model.open('rb') as stream:
                assert stream.read(1) == b'A'


def test_row_states_of_200_publications_take_under_a_second(tmp_path):
    """resolve-main-window-critique, task 7.1: one manifest read per listed Lecture."""
    from time import perf_counter
    from uuid import uuid4
    from app.artifacts.models import ArtifactStore
    from app.artifacts.publisher import GenerationPublisher
    from app.gui import PresentationApp
    from app.logseq.native import PublicationIdentity
    from test_artifact_store import publish
    publisher = GenerationPublisher(tmp_path / 'artifacts', session_validator=lambda *args: True)
    graph = str(uuid4())
    identities = [PublicationIdentity(graph, str(uuid4())) for _ in range(200)]
    for identity in identities[:100]:
        publish(publisher, identity, title='Lecture')
    store = ArtifactStore(publisher=publisher)
    started = perf_counter()
    states = PresentationApp._row_states(store, [identity.key for identity in identities], {})
    elapsed = perf_counter() - started
    assert sum(text == 'up to date' for text in states.values()) == 100
    assert sum(text == 'not generated' for text in states.values()) == 100
    assert elapsed < 1.0, elapsed


def test_text_edit_renders_once_and_installs_independent_files(native_case):
    import json
    from html import unescape
    from app.renderer.presentation import EMPTY_DELIVERY

    case = native_case
    processor = NativeProcessor(case.repo, case.directory / 'artifacts',
                                template_roots=[PUBLIC_CATALOG], output_directory=case.directory / 'output')
    first = processor.export(case.identity, requested=('presentation',))
    case.host.by_uuid[case.roles['text']]['title'] += ' ' + EMPTY_DELIVERY
    with patch.object(processor, '_payload', wraps=processor._payload) as render:
        edited = processor.export(case.identity, requested=('presentation',))
    assert sum(call.args[0].plan.target.value == 'presentation' for call in render.call_args_list) == 1
    assert edited.build.files_written == 1
    target = edited.generation.manifest['targets']['presentation']
    assert target['builtGeneration'] != first.generation.manifest['targets']['presentation']['builtGeneration']
    for dependency in target['dependencies']:
        path = edited.build.directory / dependency['path']
        assert dependency['storage'] == 'copy' and not path.is_symlink()
        assert path.stat().st_nlink == 1
    html = (edited.build.directory / target['entrypoint']).read_text()
    context = json.loads(unescape(re.search(r'data-lecturer-context="([^"]+)"', html)[1]))
    assert context['generationId'] == target['builtGeneration']
    assert EMPTY_DELIVERY in html.split('<body', 1)[1]


def _remove_figure(case):
    for role in ('figureRef', 'figure'):
        row = case.host.by_uuid.pop(case.roles[role])
        case.host.rows.pop(row['id'])


@pytest.mark.parametrize('assets,strict,checks', [(False, False, 3), (False, True, 5), (True, False, 4), (True, True, 7)])
def test_target_checks_graph_at_read_boundaries_asset_reads_and_acceptance(native_case, assets, strict, checks):
    case = native_case
    if not assets:
        _remove_figure(case)
    builder = TargetSnapshotBuilder(case.repo, case.compositions, verify_consistency=strict)
    case.host.calls.clear()
    result = builder.prepare(case.identity, 'presentation')
    assert bool(result.snapshot.assets) == assets
    assert case.host.calls.count('logseq.App.checkCurrentIsDbGraph') == checks


def test_graph_change_before_asset_capture_prevents_read(native_case):
    case = native_case
    builder = TargetSnapshotBuilder(case.repo, case.compositions)
    capture = builder.materializer.capture

    def switch_graph(*args, **kwargs):
        result = capture(*args, **kwargs)
        case.host.graph = '10000000-7994-40a3-92c4-5429f1103a6a'
        return result

    with patch.object(builder.materializer, 'capture', switch_graph), patch.object(builder.reader, 'capture') as read:
        with pytest.raises(GatewayError, match='NATIVE_GRAPH_CHANGED'):
            builder.prepare(case.identity, 'presentation')
        read.assert_not_called()


def test_text_target_rechecks_graph_before_acceptance(native_case):
    case = native_case
    _remove_figure(case)
    builder = TargetSnapshotBuilder(case.repo, case.compositions)

    def switch_graph(session, requests):
        assert not requests
        case.host.graph = '10000000-7994-40a3-92c4-5429f1103a6a'
        return ()

    with patch.object(builder.reader, 'capture', switch_graph):
        with pytest.raises(GatewayError, match='NATIVE_GRAPH_CHANGED'):
            builder.prepare(case.identity, 'presentation')
