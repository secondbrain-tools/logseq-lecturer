"""Media conversions consume snapshot-owned inputs; no graph-directory access."""
from __future__ import annotations
from dataclasses import dataclass
import hashlib,json,os,shutil,stat,subprocess,sys,tempfile
from app.artifacts.filesystem import file_version, open_regular
from time import monotonic, time_ns
from pathlib import Path
from uuid import uuid4
from functools import partial
from app.application.file_version import digest_outside_write_tick
from app.performance import report_progress, timed_step
from .transforms import transform
from .mermaid import PELE, mermaid_executable, render_mermaid
from PIL import Image
from app.logseq.assets import SnapshotAsset,SnapshotAssetStore
from app.logseq.native import NativeDataError,fingerprint

_DRAWIO_VERSION = '32.6.1'


def _bundled_converters():
    """Use only the development launcher's private tree or the embedded installation."""
    dev = os.environ.get('LECTURER_DEV_CONVERTERS')
    if dev and sys.prefix != sys.base_prefix:
        return Path(dev)
    prefix = Path(sys.prefix)
    if sys.prefix != sys.base_prefix or prefix.name != 'python':
        return None
    appdir = prefix.parent
    if (Path(__file__).resolve().is_relative_to(prefix)
            and (appdir / 'AppRun').is_file() and (appdir / 'lecturer.desktop').is_file()):
        return appdir / 'converters'
    return None


@dataclass(frozen=True)
class Derivative:
    key:str
    path:Path
    sha256:str
    bytes:int
    tools:tuple[tuple[str,str],...]

def run_converter(args,*,timeout=30,env=None,cancel=None):
    if not 0<timeout<=120:raise ValueError('MEDIA_TIMEOUT_INVALID')
    allowed={'PATH','LANG','LC_ALL','LD_LIBRARY_PATH','DISPLAY','WAYLAND_DISPLAY','XAUTHORITY','DBUS_SESSION_BUS_ADDRESS','HOME','XDG_CONFIG_HOME','XDG_CACHE_HOME'}
    with tempfile.TemporaryDirectory(prefix='lecturer-converter-') as directory:
        environment={key:value for key,value in (env or os.environ).items() if key in allowed}
        if env is None:environment.update(HOME=directory,XDG_CONFIG_HOME=directory+'/config',XDG_CACHE_HOME=directory+'/cache')
        owner = str(uuid4())
        # Draw.io Desktop checks for updates even with a fresh export profile.
        environment.update(LECTURER_RUNTIME_OWNER=owner, DRAWIO_DISABLE_UPDATE='true')
        try:process=subprocess.Popen(args,stdout=subprocess.PIPE,stderr=subprocess.PIPE,start_new_session=True,env=environment,cwd=directory)
        except OSError as error:raise NativeDataError('MEDIA_TOOL_UNAVAILABLE') from error
        from app.presentation.sessions import RuntimeSessionService,RuntimeLaunch
        process._runtime_owner=owner;process._runtime_birth=RuntimeSessionService._birth(process.pid)
        launch = RuntimeLaunch('converter', process, 0, '')
        started = monotonic()
        deadline = started + timeout
        next_update = started + 5
        try:
            while True:
                if cancel is not None and cancel.is_set():raise NativeDataError('GENERATION_CANCELLED')
                remaining=deadline-monotonic()
                if remaining<=0:raise NativeDataError('MEDIA_CONVERTER_TIMEOUT')
                try:stdout,stderr=process.communicate(timeout=min(.2,remaining));break
                except subprocess.TimeoutExpired:
                    now = monotonic()
                    if now >= next_update:
                        report_progress(f'Media converter still running — {now - started:.0f} s elapsed, '
                                        f'timeout {timeout:g} s')
                        next_update = now + 5
            if process.returncode:raise NativeDataError('MEDIA_CONVERTER_FAILED')
            return stdout.decode(errors='replace')
        finally:RuntimeSessionService._stop_launch(launch)

# The two v2 converter revisions differ only in tool verification. Accept
# their cache entries only for the equivalent, unchanged conversion code.
_V2_CONVERTERS = (
    '9b512a3cc57d855030b4fc2c15d81ea2ac7db904e47862f1b23b9bfce903ecd3',
    '6cdb1bcb46e9a8ac8db80311c886872199c23a8dddb40998dc7d9824ed4d5843',
)
_V2_MODULES = {
    'transforms.py': '4d6cd1636e389da31e8bbab13b65a5a7900d84f198e41c3d6c76179542f7004f',
    'diagrams.py': '8830ec24ab7fd1dfe97534c0b96567bbf164d03b62d6cbbb12c4ba7c4941bb90',
    'svg_pdf.py': '6831affac806798aa458423b703ce2714c452bc0c0a6cf4921eedfb6d10fd992',
}


def _derivative_keys(asset, tools, settings, kind, browser):
    modules = ['mermaid.py' if kind == 'mermaid' else 'transforms.py']
    if kind in ('diagram', 'svg', 'mermaid'):
        modules.append('diagrams.py')
    if browser:
        modules.append('svg_pdf.py')
    implementation = {name: hashlib.sha256(Path(__file__).with_name(name).read_bytes()).hexdigest()
                      for name in modules}
    version = fingerprint(tools)
    yield asset.derivative_key('native-media-v3', version, dict(settings, implementation=implementation))
    if all(digest == _V2_MODULES.get(name) for name, digest in implementation.items()):
        for converter in _V2_CONVERTERS:
            legacy = [converter, _V2_MODULES['diagrams.py'], _V2_MODULES['svg_pdf.py']]
            yield asset.derivative_key('native-media-v2', version, dict(settings, implementation=legacy))


class NativeMediaProcessor:
    def __init__(self,cache,*,ffmpeg='ffmpeg',drawio=None,drawio_version=None,timeout=30,cancel=None,chromium=None,tool_cache=None):
        self.tool_cache = tool_cache
        self.chromium=chromium;self.cancel=cancel;self.cache=Path(cache).absolute();self.sources=SnapshotAssetStore(self.cache/'sources');self.ffmpeg=ffmpeg;self.timeout=timeout
        self._bundled = _bundled_converters()
        self.drawio = Path(drawio).resolve() if drawio else None
        self.drawio_version = drawio_version
        if not 0<timeout<=120:raise ValueError('MEDIA_TIMEOUT_INVALID')

    @staticmethod
    def _cached_derivative(target, filename, asset, tools):
        manifest = target / 'derivative.json'
        if target.is_symlink() or manifest.is_symlink():
            raise NativeDataError('MEDIA_CACHE_INTEGRITY_ERROR')
        if not manifest.exists():
            try:
                # The filesystem removes only an empty directory. A complete
                # derivative can be published by another worker at any time.
                target.rmdir()
            except FileNotFoundError:
                return None
            except OSError as error:
                if manifest.is_symlink() or not manifest.is_file():
                    raise NativeDataError('MEDIA_CACHE_INTEGRITY_ERROR') from error
            else:
                return None

        path = target / filename
        try:
            metadata = json.loads(manifest.read_text())
            if (
                metadata['key'] != target.name
                or metadata['sourceSha256'] != asset.sha256
                or metadata['tools'] != tools
                or path.is_symlink()
                or not path.is_file()
                or path.stat().st_mode & 0o222
                or hashlib.sha256(path.read_bytes()).hexdigest() != metadata['sha256']
            ):
                raise ValueError('Invalid media derivative')
        except (OSError, ValueError, KeyError, TypeError) as error:
            raise NativeDataError('MEDIA_CACHE_INTEGRITY_ERROR') from error
        return Derivative(target.name, path, metadata['sha256'], path.stat().st_size, tuple(sorted(tools.items())))

    def _tool_digest(self, path):
        """Reuse only a digest confirmed against the same open file and tool path."""
        try:
            resolved = path.resolve(strict=True)
            key = ('media-tool', resolved)
            with open_regular(resolved) as source:
                info = os.fstat(source.fileno())
                if not stat.S_ISREG(info.st_mode):
                    raise NativeDataError('MEDIA_TOOL_UNAVAILABLE')
                version = file_version(info)
                stable = digest_outside_write_tick(time_ns(), info.st_mtime_ns, info.st_ctime_ns)
                cache = self.tool_cache if info.st_ino and info.st_ctime_ns and stable else None
                prior = cache.get(key) if cache is not None else None
                if prior is not None and prior[0] == version:
                    digest = prior[1]
                else:
                    digest = hashlib.file_digest(source, 'sha256').hexdigest()
                if (file_version(os.fstat(source.fileno())) != version
                        or file_version(path.stat()) != version):
                    raise NativeDataError('MEDIA_TOOL_CHANGED')
        except OSError as error:
            raise NativeDataError('MEDIA_TOOL_UNAVAILABLE') from error
        if cache is not None and (prior is None or prior[0] != version):
            cache.put(key, (version, digest))
        return digest

    def _mermaid_descriptor(self, executable):
        return {'qjsSha256': self._tool_digest(executable), 'peleSha256': self._tool_digest(PELE)}

    def _drawio_descriptor(self):
        if not self.drawio or not self.drawio.is_file() or self.drawio_version != _DRAWIO_VERSION:
            raise NativeDataError('DRAWIO_TOOL_UNQUALIFIED')
        archive = self.drawio.parent / 'resources/app.asar'
        if not archive.is_file():
            raise NativeDataError('DRAWIO_BUNDLE_UNAVAILABLE')
        return {'version': self.drawio_version, 'executableSha256': self._tool_digest(self.drawio),
                'appAsarSha256': self._tool_digest(archive)}

    def tool_descriptors(self,assets,*,document_svg=False):
        result={}
        diagram = next((a for a in assets if a.kind == 'mermaid'), None)
        if diagram:
            executable = mermaid_executable(diagram.owner_uuids[0], self._bundled)
            result['pele'] = self._mermaid_descriptor(executable)
        if any(a.kind in ('mp4','webm','mov') for a in assets):
            executable=Path(shutil.which(str(self.ffmpeg)) or str(self.ffmpeg)).absolute()
            if not executable.is_file():raise NativeDataError('MEDIA_TOOL_UNAVAILABLE')
            result['ffmpeg']={'version':run_converter([str(executable),'-version'],timeout=min(self.timeout,8),cancel=self.cancel).splitlines()[0],'executableSha256':self._tool_digest(executable)}
        if any(a.kind=='drawio' for a in assets):
            result['drawio'] = self._drawio_descriptor()
        if document_svg:
            from .svg_pdf import has_html_labels,chromium_tool
            if any(a.kind=='drawio' or (a.kind=='svg' and has_html_labels(a.data)) for a in assets):
                executable,version=chromium_tool(self.chromium,run_converter,timeout=min(self.timeout,8),cancel=self.cancel)
                result['svgPdf']={'version':version,'executableSha256':self._tool_digest(executable)}
        return result
    def convert(self,asset:SnapshotAsset,*,thumbnail=(640,640),poster_frame=0,all_layers=False,browser_video=False,document_svg=False):
        if not isinstance(poster_frame,(int,float)) or poster_frame<0 or len(thumbnail)!=2 or any(type(v) is not int or not 0<v<=16384 for v in thumbnail):raise ValueError('MEDIA_SETTINGS_INVALID')
        source=self.sources.materialize(asset);tools={'pillow':Image.__version__}
        if asset.kind in ('png','jpg','jpeg','gif','webp'):kind='image';filename='thumbnail.png'
        elif asset.kind=='svg':kind='svg';filename='image.svg'
        elif asset.kind=='mermaid':
            kind='mermaid';filename='diagram.svg'
            executable = mermaid_executable(asset.owner_uuids[0], self._bundled)
            tools.update(self._mermaid_descriptor(executable))
        elif asset.kind in ('mp4','webm','mov'):
            kind='video';filename='video.webm' if browser_video else 'poster.png';tools['ffmpeg']=run_converter([self.ffmpeg,'-version'],timeout=self.timeout,cancel=self.cancel).splitlines()[0]
        elif asset.kind=='drawio':
            kind='diagram';filename='diagram.svg'
            descriptor = self._drawio_descriptor()
            tools.update(drawio=descriptor['version'], drawioBundleSha256=fingerprint(
                [descriptor['executableSha256'], descriptor['appAsarSha256']]))
        else:raise NativeDataError('MEDIA_KIND_UNQUALIFIED')
        browser=None
        if document_svg and asset.kind in ('svg','drawio'):
            from .svg_pdf import has_html_labels,chromium_tool
            if asset.kind=='drawio' or has_html_labels(asset.data):
                browser,version=chromium_tool(self.chromium,run_converter,timeout=min(self.timeout,8),cancel=self.cancel)
                tools.update(chromium=version,chromiumSha256=self._tool_digest(browser));filename='diagram.pdf'
        settings = {'thumbnail': thumbnail, 'posterFrame': poster_frame, 'allLayers': bool(all_layers),
                    'browserVideo': bool(browser_video), 'documentSvg': bool(document_svg)}
        keys = _derivative_keys(asset, tools, settings, kind, browser)
        key = next(keys)
        target = self.cache / 'derivatives' / key
        cached = self._cached_derivative(target, filename, asset, tools)
        if cached is None:
            for legacy in keys:
                cached = self._cached_derivative(target.with_name(legacy), filename, asset, tools)
                if cached is not None:
                    break
        if cached is not None:
            if kind == 'video' or browser or kind == 'diagram':
                report_progress(f'Reused cached {filename}')
            return cached
        staging = self.cache / '.runs' / str(uuid4())
        staging.mkdir(parents=True)
        output = staging / filename
        try:
            labels = {'video.webm': 'Encode presentation video with FFmpeg',
                      'poster.png': 'Extract video poster with FFmpeg',
                      'diagram.pdf': 'Render diagram PDF with Chromium',
                      'diagram.svg': 'Render Mermaid diagram' if kind == 'mermaid' else 'Export diagram with Draw.io'}
            with timed_step(labels.get(filename, 'Convert ' + filename)):
                run = partial(run_converter, timeout=self.timeout, cancel=self.cancel)
                if kind == 'mermaid':
                    render_mermaid(source, output, executable, run, asset.owner_uuids[0])
                else:
                    transform(kind, source, output, run=run,
                              thumbnail=thumbnail, browser=browser, browser_video=browser_video,
                              ffmpeg=self.ffmpeg, poster_frame=poster_frame, drawio=self.drawio,
                              all_layers=all_layers)
            data=output.read_bytes();digest=hashlib.sha256(data).hexdigest();(staging/'derivative.json').write_text(json.dumps({'sha256':digest,'key':key,'sourceSha256':asset.sha256,'tools':tools})+'\n')
            for file in staging.iterdir():file.chmod(0o444)
            target.parent.mkdir(parents=True,exist_ok=True)
            try:staging.rename(target)
            except OSError:
                if not target.is_dir():raise
                # Another worker may have published this content key. Verify its
                # bytes and metadata rather than replacing an immutable result.
                return self.convert(asset,thumbnail=thumbnail,poster_frame=poster_frame,all_layers=all_layers,browser_video=browser_video,document_svg=document_svg)
            return Derivative(key,target/filename,digest,len(data),tuple(sorted(tools.items())))
        finally:
            if staging.exists():shutil.rmtree(staging)
