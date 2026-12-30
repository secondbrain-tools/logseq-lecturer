"""Development benchmark. Live mode only reads the configured publication list."""
from pathlib import Path
from time import perf_counter, sleep
from unittest.mock import patch
import argparse,json,sys,time
from tempfile import TemporaryDirectory
from math import ceil
from statistics import median

ROOT=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(ROOT),str(ROOT/'tests/native')]
from app.logseq.gateway import Endpoint,NativeGateway
from app.logseq.repository import NativeRepository
from app.logseq.selection import NativeSelection


def measure(name,repository,operation):
    gateway=repository.gateway;before=gateway.request_count;metrics=gateway.metrics();started=perf_counter()
    with patch.object(repository,'schema',wraps=repository.schema) as schema:
        result=operation()
    delta={key:{'count':value['count']-metrics.get(key,{}).get('count',0),
        'seconds':round(value['seconds']-metrics.get(key,{}).get('seconds',0),4)}
        for key,value in gateway.metrics().items()}
    return result,{'operation':name,'seconds':round(perf_counter()-started,4),
        'requests':gateway.request_count-before,'schemaReads':schema.call_count,
        'transport':{k:v for k,v in delta.items() if v['count']}}


def measure_unchanged_generation(samples, chromium=None):
    """Use a fresh processor per export while keeping one fixture and output."""
    from app.logseq.native import AutoUpdate
    from app.native_processor import NativeProcessor
    from catalog_roots import PUBLIC_CATALOG
    from test_target_snapshot import TargetSnapshotTests

    if samples < 1:
        raise ValueError('Provide at least one sample')
    case = TargetSnapshotTests()
    case.setUp()
    try:
        config = {}
        if chromium:
            from test_svg_pdf import SVG
            config = {'tools': {'chromium': str(chromium.absolute())}}
            (case.directory / 'assets' / 'diagram.svg').write_bytes(SVG)
            case.host.by_uuid[case.roles['text']]['title'] = '![Diagram](../assets/diagram.svg)'

        def export():
            processor = NativeProcessor(
                case.repo, case.directory / 'artifacts', template_roots=[PUBLIC_CATALOG],
                output_directory=case.directory / 'output', auto_update=AutoUpdate(), config=config)
            started = perf_counter()
            result = processor.export(case.identity, changed_only=True, on_presentation=lambda _: None)
            return result.generation.pointer['revision'], (perf_counter() - started) * 1000

        revision, initial = export()
        if chromium and not any((case.directory / 'artifacts' / '.media-cache' / 'derivatives').glob('*/diagram.pdf')):
            raise RuntimeError('The fixture did not exercise Chromium printing')
        elapsed = []
        for _ in range(samples):
            current, milliseconds = export()
            if current != revision:
                raise RuntimeError('An unchanged export advanced the revision')
            elapsed.append(milliseconds)
        return report_samples('unchanged-generation', elapsed, unit='ms', initialMs=initial,
                              diagram=bool(chromium))
    finally:
        case.doCleanups()


def measure_build_reuse():
    import random
    from PIL import Image
    from app.native_processor import NativeProcessor
    from app.template_architecture import AssetMode
    from test_target_snapshot import TargetSnapshotTests

    reports = []
    for mode in ('copy-baseline', 'incremental'):
        case = TargetSnapshotTests()
        case.setUp()
        try:
            data = random.Random(42).randbytes(3 * 1024 * 1024)
            Image.frombytes('RGB', (1024, 1024), data).save(case.image_path)
            processor = NativeProcessor(
                case.repo, case.directory/'artifacts', template_roots=[ROOT.parents[1]/'template-modules'],
                output_directory=case.directory/'output' if mode == 'incremental' else None,
            )
            materializer = processor.materializer
            prepare = materializer.materialize_compile_inputs
            copied_inputs = []

            def compiler_inputs(composition, workspace, *, snapshot):
                if mode == 'copy-baseline':
                    inputs = materializer.materialize(composition, workspace, mode=AssetMode.COPY, snapshot=snapshot)
                else:
                    inputs = prepare(composition, workspace, snapshot=snapshot)
                copied_inputs.extend(item.size for item in inputs.files if item.strategy == 'copy')
                return inputs

            materializer.materialize_compile_inputs = compiler_inputs
            processor.export(case.identity)
            copied_inputs.clear()
            row = case.host.by_uuid[case.roles['text']]
            row['title'] += ' Warm repeat-build content edit.'
            progress = []
            result, report = measure(mode, case.repo, lambda: processor.export(case.identity, progress=progress.append))
            files = {record['path']: record for target in result.generation.manifest['targets'].values()
                     for record in target.get('dependencies', [])}
            report.update(
                compilerCopiedFiles=len(copied_inputs), compilerCopiedBytes=sum(copied_inputs),
                generationCopiedBytes=sum(item['bytes'] for item in files.values() if item['storage'] == 'copy'),
                completeBuildBytes=sum(item['bytes'] for item in files.values()),
                buildFilesWritten=result.build.files_written if result.build else 0,
                buildBytesWritten=result.build.bytes_written if result.build else 0,
                phases=[step for step in progress if 'completed in' in step],
            )
            reports.append(report)
        finally:
            case.doCleanups()
    return reports


HEAVY_BYTES = 624 * 1024 * 1024


def deterministic_backing(root, size=HEAVY_BYTES):
    """Deterministic 624 MiB resource backing file, generated once per run."""
    path = Path(root) / 'weight-model.bin'
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists() or path.stat().st_size != size:
        import random
        chunk = random.Random(7).randbytes(4 * 1024 * 1024)
        with open(path, 'wb') as handle:
            written = 0
            while written < size:
                piece = chunk[:min(len(chunk), size - written)]
                handle.write(piece)
                written += len(piece)
    return path


def phases(progress):
    """Extract (label, seconds) pairs from export progress lines."""
    result = []
    for step in progress:
        if 'completed in' in step:
            label, _, seconds = step.rpartition(' — completed in ')
            result.append((label, float(seconds.rstrip(' s'))))
    return result


def summarize(samples):
    values = sorted(samples)
    count = len(values)
    return {'count': count, 'median': median(values) if count else None,
            'p90': values[ceil(0.9 * count) - 1] if count else None}


def report_samples(name, samples, **extra):
    report = {'operation': name, **summarize(samples), 'errors': sum(1 for value in samples if value is None)}
    report.update(extra)
    return report


def process_io():
    """Linux counters include cached I/O without tracing individual paths."""
    try:
        rows = Path('/proc/self/io').read_text().splitlines()
    except OSError:
        return {}
    counters = dict(row.split(': ', 1) for row in rows)
    return {key: int(counters[key]) for key in ('rchar', 'wchar', 'read_bytes', 'write_bytes') if key in counters}


class PerformanceWorkload:
    """V5 workload: fixture variants, warm samples, cold runs and preview phases."""

    VARIANTS = ('small', 'heavy', 'combined')

    def __init__(self, variant, backing, samples=20, *, mode='direct'):
        import sys
        sys.path[:0] = [str(ROOT.parent / 'tests' / 'native')]
        from test_target_snapshot import TargetSnapshotTests
        from app.native_processor import NativeProcessor
        from app_component_fixture import app_component_fixture
        self.variant = variant
        self.samples = samples
        self.mode = mode
        self.edit_marker = None
        self.edit_index = 0
        if variant == 'small':
            case = TargetSnapshotTests()
            case.setUp()
            self.case = case
            self.processor = NativeProcessor(
                case.repo, case.directory / 'artifacts',
                template_roots=[ROOT.parents[1] / 'template-modules'],
                output_directory=case.directory / 'build', config={'export': {'keep-generations': mode == 'history'}})
            self.identity = case.identity
            self.cleanup = case.doCleanups
        else:
            requested = ('presentation', 'document') if variant == 'combined' else ('presentation',)
            from contextlib import ExitStack
            self._stack = ExitStack()
            holder = TemporaryDirectory(prefix='lecturer-bench-fixture-')
            self._stack.enter_context(holder)
            directory = Path(holder.name) / 'artifacts'
            self._fixture = app_component_fixture(
                directory, 'fixture-simulator', ('Phase', 'Phase', 'Sweep'),
                overlay=(('model/weight-model.bin', backing),) if backing else ())
            self.processor, self.identity = self._stack.enter_context(self._fixture)
            fixture = self.processor
            self.processor = NativeProcessor(
                fixture.repository, directory, template_roots=fixture.template_roots, catalog=fixture._catalog,
                output_directory=directory.parent / 'build', config={'export': {'keep-generations': mode == 'history'}})
            self.case = fixture._fixture_case
            self.requested = requested
            from app.template_architecture import PageHeaderSelection
            self.requests = {'presentation': PageHeaderSelection(preset='fixture-simulator-preset')}
            self.cleanup = self._stack.close

    def export(self, *, label='export', **kwargs):
        requested = getattr(self, 'requested', ('presentation',))
        kwargs.setdefault('requests', getattr(self, 'requests', None))
        kwargs.setdefault('changed_only', True)
        progress = []
        requests_before = self.processor.gateway.request_count
        io_before = process_io()
        started = perf_counter()
        result = self.processor.export(self.identity, requested=requested, progress=progress.append, **kwargs)
        elapsed = perf_counter() - started
        io_after = process_io()
        if self.edit_marker and label in ('export.text-only', 'export.edit-ack'):
            entry = result.generation.manifest['targets']['presentation']['entrypoint']
            if self.edit_marker not in (result.generation.directory / entry).read_text(encoding='utf-8'):
                raise RuntimeError(f'Presentation did not render {self.edit_marker!r}')
        files = {record['path']: record for target in result.generation.manifest['targets'].values()
                 for record in target.get('dependencies', [])}
        return {'operation': label, 'seconds': elapsed,
                'phases': phases(progress), 'filesWritten': result.build.files_written if result.build else 0,
                'bytesWritten': result.build.bytes_written if result.build else 0,
                'generationBytes': sum(item['bytes'] for item in files.values()),
                'regularClosureBytes': sum(item['bytes'] for item in files.values() if item['storage'] == 'copy'),
                'processIo': {key: io_after[key] - value for key, value in io_before.items() if key in io_after},
                'gatewayRequests': self.processor.gateway.request_count - requests_before}

    def text_edit(self):
        from app_component_fixture import fixture_identity
        target = self.case.roles['text'] if self.variant == 'small' else fixture_identity('slide1-fallback')
        self.edit_index += 1
        self.edit_marker = f'Warm text-only edit {self.edit_index}.'
        self.case.host.by_uuid[target]['title'] += ' ' + self.edit_marker

    def preview_report(self):
        """Server-side open/availability phases against the real preview service."""
        import sys
        sys.path[:0] = [str(ROOT.parent / 'tests' / 'native')]
        from app.presentation.native_preview import NativePreviewService
        from uuid import uuid4
        from urllib.request import build_opener, ProxyHandler
        service = NativePreviewService(self.processor.publisher, state_root=self.processor.root.parent / 'bench-preview')
        opens, availabilities = [], []
        try:
            opener = build_opener(ProxyHandler({}))
            for _ in range(min(5, self.samples)):
                started = perf_counter()
                url = service.open_publication(self.identity)
                opens.append(perf_counter() - started)
                started = perf_counter()
                with opener.open(url) as response:
                    response.read()
                availabilities.append(perf_counter() - started)
        finally:
            service.close()
        return {'open': report_samples('preview.open', opens),
                'openPlusShell': report_samples('preview.shell', availabilities)}

    def watcher_report(self):
        from app.watcher.page_monitor import DependencyProbe
        probe = DependencyProbe(self.processor)
        started = perf_counter()
        probe.capture(self.identity)
        base = perf_counter() - started
        self.text_edit()
        started = perf_counter()
        probe.capture(self.identity)
        return {'baselineSeconds': round(base, 4), 'detectionSeconds': round(perf_counter() - started, 4)}


def measure_performance(args):
    import subprocess, platform
    samples = args.samples
    backing_parent = Path(args.workdir) if args.workdir else Path(__file__).parent / 'output'
    backing_parent.mkdir(parents=True, exist_ok=True)
    backing = str(deterministic_backing(backing_parent / 'benchmark-heavy-backing')) if args.variant != 'small' else None
    workload = PerformanceWorkload(args.variant, backing, samples=samples, mode=args.mode)
    try:
        if args.serve:
            workload.export(label='prime')
            serve_preview(workload)
            return None
        report = {'variant': args.variant, 'mode': args.mode, 'samples': samples, 'environment': {
            'platform': platform.platform(), 'python': platform.python_version(),
            'artifactFilesystem': __import__('os').statvfs(workload.processor.root).f_bsize,
        }, 'warm': [], 'cold': []}
        report['first'] = workload.export(label='prime')
        for _ in range(samples):
            report['warm'].append(workload.export(label='export.unchanged'))
            workload.text_edit()
            report['warm'].append(workload.export(label='export.text-only'))
        report['preview'] = workload.preview_report()
        report['watcher'] = workload.watcher_report()
        phases = {}
        for sample in report['warm']:
            for label, seconds in sample['phases']:
                phases.setdefault(label, []).append(seconds)
        report['warmPhases'] = {label: summarize(values) for label, values in sorted(phases.items())}
        report['warmOperations'] = {
            name: report_samples(name, [sample['seconds'] for sample in report['warm'] if sample['operation'] == name],
                                 bytesWritten=sum(sample['bytesWritten'] for sample in report['warm'] if sample['operation'] == name),
                                 gatewayRequests=sum(sample['gatewayRequests'] for sample in report['warm'] if sample['operation'] == name))
            for name in ('export.unchanged', 'export.text-only')}
        if args.cold:
            for _ in range(args.cold):
                command = [args.python, str(Path(__file__)), '--performance', '--variant', args.variant,
                           '--cold-single', '--mode', args.mode, '--workdir', str(backing_parent)]
                completed = subprocess.run(command, capture_output=True, text=True, timeout=3600)
                if completed.returncode != 0:
                    report['cold'].append({'error': completed.stderr[-2000:]})
                else:
                    report['cold'].append(json.loads(completed.stdout.splitlines()[-1]))
        return report
    finally:
        workload.cleanup()


def cold_single(args):
    """One fresh-process export for cold-run aggregation (runs to stdout as one JSON line)."""
    backing_parent = Path(args.workdir) if args.workdir else Path(__file__).parent / 'output'
    backing = str(deterministic_backing(backing_parent / 'benchmark-heavy-backing')) if args.variant != 'small' else None
    workload = PerformanceWorkload(args.variant, backing, mode=args.mode)
    try:
        sample = workload.export(label='export.cold')
        sample['cold'] = True
        return sample
    finally:
        workload.cleanup()


def serve_preview(workload):
    """Serve the committed workload and print a descriptor for the browser harness.

    The harness drops an 'edit' request into the control file; each request
    applies one text edit, exports and appends the commit wall-clock time to
    the state JSONL file so the browser can measure commit-to-ready latency.
    """
    from app.presentation.native_preview import NativePreviewService
    control_dir = TemporaryDirectory(prefix='lecturer-bench-control-')
    control = Path(control_dir.name) / 'control'
    state = Path(control_dir.name) / 'state.jsonl'
    control.touch()
    service = NativePreviewService(workload.processor.publisher,
                                   state_root=workload.processor.root.parent / 'bench-preview').start()
    workload.processor.publisher.on_commit = lambda result: service.notify_commit(workload.identity, result.pointer['revision'])
    url = service.open_publication(workload.identity)
    print(json.dumps({'url': url, 'control': str(control), 'state': str(state),
                      'editAnchorText': 'M9-TEXT-TOKEN' if workload.variant == 'small' else 'Static explanation for Phase'}), flush=True)
    try:
        while True:
            if control.read_text().strip() == 'edit':
                control.write_text('')
                started = perf_counter()
                workload.text_edit()
                result = workload.export(label='export.edit-ack')
                ack = perf_counter() - started
                with state.open('a') as handle:
                    handle.write(json.dumps({'commitAt': time.time(), 'ackSeconds': ack,
                                             'marker': workload.edit_marker, 'seconds': result['seconds'],
                                             'phases': result['phases'], 'processIo': result['processIo'],
                                             'bytesWritten': result['bytesWritten']}) + '\n')
            sleep(0.2)
    except KeyboardInterrupt:
        pass
    finally:
        service.close()
        control_dir.cleanup()


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--live-list',action='store_true')
    mode.add_argument('--unchanged-generation', action='store_true',
                      help='Repeat a combined export with fresh processors on one isolated fixture')
    parser.add_argument('--chromium', type=Path,
                        help='Exercise SVG printing with this executable in --unchanged-generation')
    mode.add_argument('--build-reuse', action='store_true', help='Compare warm content-only HTML/PDF rebuilds')
    mode.add_argument('--performance', action='store_true', help='V5 reproducible performance workload')
    parser.add_argument('--cold-single', action='store_true', help=argparse.SUPPRESS)
    parser.add_argument('--variant', choices=PerformanceWorkload.VARIANTS, default='small')
    parser.add_argument('--mode', choices=('direct', 'history'), default='direct')
    parser.add_argument('--samples', type=int, default=20)
    parser.add_argument('--cold', type=int, default=0, help='Independent cold runs (fresh processes)')
    parser.add_argument('--workdir', type=Path, help='Directory for the deterministic heavy backing file')
    parser.add_argument('--python', default=sys.executable or 'python3')
    parser.add_argument('--serve', action='store_true', help='Serve the preview for the browser harness (with --performance)')
    parser.add_argument('--config',type=Path)
    args=parser.parse_args();reports=[]
    if args.chromium and not args.unchanged_generation:
        parser.error('--chromium requires --unchanged-generation')
    if args.unchanged_generation:
        reports.append(measure_unchanged_generation(args.samples, args.chromium))
    elif args.cold_single:
        print(json.dumps(cold_single(args)));return
    elif args.performance:
        report=measure_performance(args)
        if report is not None:reports.append(report)
    elif args.build_reuse:
        reports=measure_build_reuse()
    elif args.live_list:
        import yaml
        from app.config import get_user_config_dir
        config=args.config or Path(get_user_config_dir())/'config.yaml'
        connection=yaml.safe_load(config.read_text())['logseq']
        gateway=NativeGateway(Endpoint(connection['url'],connection['token']))
        repository=NativeRepository(gateway)
        _,report=measure('connect',repository,gateway.connect);reports.append(report)
        selection,report=measure('selection',repository,lambda:NativeSelection(repository).refresh())
        report.update(publications=len(selection.options),groups=len(selection.groups));reports.append(report)
    else:
        from test_selection import SelectionTests
        from test_target_snapshot import TargetSnapshotTests
        from app.native_processor import NativeProcessor
        from app.watcher.page_monitor import DependencyProbe
        case=SelectionTests();case.setUp()
        try:
            _,report=measure('selection',case.repo,lambda:NativeSelection(case.repo).refresh());reports.append(report)
        finally:case.doCleanups()
        case=TargetSnapshotTests();case.setUp()
        try:
            processor=NativeProcessor(case.repo,case.directory/'artifacts',template_roots=[ROOT.parents[1]/'template-modules'])
            for name,operation in (
                ('export.presentation',lambda:processor.export(case.identity,requested=('presentation',))),
                ('export.manual.warm-forced',lambda:processor.export(case.identity,requested=('presentation',))),
                ('export.unchanged',lambda:processor.export(case.identity,requested=('presentation',),changed_only=True)),
                ('watcher',lambda:DependencyProbe(processor).capture(case.identity))):
                _,report=measure(name,case.repo,operation);reports.append(report)
        finally:case.doCleanups()
    print(json.dumps({'operations':reports},indent=2))


if __name__=='__main__':main()
