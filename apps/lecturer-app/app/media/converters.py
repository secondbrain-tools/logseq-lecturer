"""Media conversions consume snapshot-owned inputs; no graph-directory access."""
from __future__ import annotations
from dataclasses import dataclass
import hashlib,json,os,shutil,signal,subprocess,tempfile
from time import monotonic
from pathlib import Path
from uuid import uuid4
import xml.etree.ElementTree as ET
from PIL import Image
from app.logseq.assets import SnapshotAsset,SnapshotAssetStore
from app.logseq.native import NativeDataError,fingerprint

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
        owner=str(uuid4());environment['LECTURER_RUNTIME_OWNER']=owner
        try:process=subprocess.Popen(args,stdout=subprocess.PIPE,stderr=subprocess.PIPE,start_new_session=True,env=environment,cwd=directory)
        except OSError as error:raise NativeDataError('MEDIA_TOOL_UNAVAILABLE') from error
        from app.presentation.sessions import RuntimeSessionService,RuntimeLaunch
        process._runtime_owner=owner;process._runtime_birth=RuntimeSessionService._birth(process.pid)
        launch=RuntimeLaunch('converter',process,0,'');deadline=monotonic()+timeout
        try:
            while True:
                if cancel is not None and cancel.is_set():raise NativeDataError('GENERATION_CANCELLED')
                remaining=deadline-monotonic()
                if remaining<=0:raise NativeDataError('MEDIA_CONVERTER_TIMEOUT')
                try:stdout,stderr=process.communicate(timeout=min(.2,remaining));break
                except subprocess.TimeoutExpired:pass
            if process.returncode:raise NativeDataError('MEDIA_CONVERTER_FAILED')
            return stdout.decode(errors='replace')
        finally:RuntimeSessionService._stop_launch(launch)

class NativeMediaProcessor:
    def __init__(self,cache,*,ffmpeg='ffmpeg',drawio=None,drawio_version=None,timeout=30,cancel=None,chromium=None):
        self.chromium=chromium;self.cancel=cancel;self.cache=Path(cache).absolute();self.sources=SnapshotAssetStore(self.cache/'sources');self.ffmpeg=ffmpeg;self.drawio=Path(drawio).resolve() if drawio else None;self.drawio_version=drawio_version;self.timeout=timeout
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

    def tool_descriptors(self,assets,*,document_svg=False):
        result={}
        if any(a.kind in ('mp4','webm','mov') for a in assets):
            executable=Path(shutil.which(str(self.ffmpeg)) or str(self.ffmpeg)).absolute()
            if not executable.is_file():raise NativeDataError('MEDIA_TOOL_UNAVAILABLE')
            result['ffmpeg']={'version':run_converter([str(executable),'-version'],timeout=min(self.timeout,8),cancel=self.cancel).splitlines()[0],'executableSha256':hashlib.sha256(executable.read_bytes()).hexdigest()}
        if any(a.kind=='drawio' for a in assets):
            if not self.drawio or not self.drawio.is_file() or self.drawio_version!='32.6.1':raise NativeDataError('DRAWIO_TOOL_UNQUALIFIED')
            archive=self.drawio.parent/'resources/app.asar'
            if not archive.is_file():raise NativeDataError('DRAWIO_BUNDLE_UNAVAILABLE')
            result['drawio']={'version':self.drawio_version,'executableSha256':hashlib.sha256(self.drawio.read_bytes()).hexdigest(),'appAsarSha256':hashlib.sha256(archive.read_bytes()).hexdigest()}
        if document_svg:
            from .svg_pdf import has_html_labels,chromium_tool
            if any(a.kind=='drawio' or (a.kind=='svg' and has_html_labels(a.data)) for a in assets):
                executable,version=chromium_tool(self.chromium,run_converter,timeout=min(self.timeout,8),cancel=self.cancel)
                result['svgPdf']={'version':version,'executableSha256':hashlib.sha256(executable.read_bytes()).hexdigest()}
        return result
    def convert(self,asset:SnapshotAsset,*,thumbnail=(640,640),poster_frame=0,all_layers=False,browser_video=False,document_svg=False):
        if not isinstance(poster_frame,(int,float)) or poster_frame<0 or len(thumbnail)!=2 or any(type(v) is not int or not 0<v<=16384 for v in thumbnail):raise ValueError('MEDIA_SETTINGS_INVALID')
        source=self.sources.materialize(asset);tools={'pillow':Image.__version__}
        if asset.kind in ('png','jpg','jpeg','gif','webp'):kind='image';filename='thumbnail.png'
        elif asset.kind=='svg':kind='svg';filename='image.svg'
        elif asset.kind in ('mp4','webm','mov'):
            kind='video';filename='video.webm' if browser_video else 'poster.png';tools['ffmpeg']=run_converter([self.ffmpeg,'-version'],timeout=self.timeout,cancel=self.cancel).splitlines()[0]
        elif asset.kind=='drawio':
            kind='diagram';filename='diagram.svg'
            if not self.drawio or not self.drawio.is_file() or self.drawio_version!='32.6.1':raise NativeDataError('DRAWIO_TOOL_UNQUALIFIED')
            archive=self.drawio.parent/'resources/app.asar'
            if not archive.is_file():raise NativeDataError('DRAWIO_BUNDLE_UNAVAILABLE')
            tools.update(drawio=self.drawio_version,drawioBundleSha256=fingerprint([hashlib.sha256(self.drawio.read_bytes()).hexdigest(),hashlib.sha256(archive.read_bytes()).hexdigest()]))
        else:raise NativeDataError('MEDIA_KIND_UNQUALIFIED')
        browser=None
        if document_svg and asset.kind in ('svg','drawio'):
            from .svg_pdf import has_html_labels,chromium_tool
            if asset.kind=='drawio' or has_html_labels(asset.data):
                browser,version=chromium_tool(self.chromium,run_converter,timeout=min(self.timeout,8),cancel=self.cancel)
                tools.update(chromium=version,chromiumSha256=hashlib.sha256(browser.read_bytes()).hexdigest());filename='diagram.pdf'
        implementation=[hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),hashlib.sha256(Path(__file__).with_name('diagrams.py').read_bytes()).hexdigest(),hashlib.sha256(Path(__file__).with_name('svg_pdf.py').read_bytes()).hexdigest()]
        key=asset.derivative_key('native-media-v2',fingerprint(tools),{'thumbnail':thumbnail,'posterFrame':poster_frame,'allLayers':bool(all_layers),'browserVideo':bool(browser_video),'documentSvg':bool(document_svg),'implementation':implementation});target=self.cache/'derivatives'/key
        cached = self._cached_derivative(target, filename, asset, tools)
        if cached is not None:
            return cached
        staging=self.cache/'.runs'/str(uuid4());staging.mkdir(parents=True);output=staging/filename
        try:
            if kind=='image':
                with Image.open(source) as image:
                    image=image.convert('RGBA');image.thumbnail(thumbnail);image.save(output)
            elif kind=='svg':
                from .diagrams import safe_svg
                data=ET.tostring(safe_svg(source.read_bytes()),encoding='utf-8')
                if browser:
                    from .svg_pdf import render_svg_pdf
                    render_svg_pdf(data,output,browser,run_converter,timeout=self.timeout,cancel=self.cancel)
                else:output.write_bytes(data)
            elif kind=='video':
                if browser_video:
                    run_converter([self.ffmpeg,'-y','-loglevel','error','-i',str(source),'-map','0:v:0','-map','0:a?','-sn','-dn','-c:v','libvpx-vp9','-deadline','realtime','-cpu-used','8','-crf','32','-b:v','0','-c:a','libopus','-f','webm',str(output)],timeout=self.timeout,cancel=self.cancel)
                    if output.stat().st_size<32:raise NativeDataError('VIDEO_DERIVATIVE_INVALID')
                else:
                    run_converter([self.ffmpeg,'-y','-loglevel','error','-ss',str(poster_frame),'-i',str(source),'-frames:v','1',str(output)],timeout=self.timeout,cancel=self.cancel)
                    with Image.open(output) as image:assert image.width>0 and image.height>0
            else:
                # Draw.io requires a source extension; this private copy is made
                # from an immutable accepted source, never a live graph file.
                from .diagrams import drawio_projection,normalize_drawio_svg
                projected,layers=drawio_projection(source.read_bytes(),all_layers=all_layers)
                drawing=staging/'source.drawio';drawing.write_bytes(projected);profile=staging/'profile';profile.mkdir()
                # Draw.io picks its format from the file name; a document derivative is named .pdf.
                exported=staging/'drawio-export.svg'
                run_converter([str(self.drawio),'--no-sandbox','--disable-gpu','--export','--format','svg','--output',str(exported),str(drawing),'--user-data-dir='+str(profile/'electron')],timeout=self.timeout,cancel=self.cancel,env={**os.environ,'HOME':str(profile),'XDG_CONFIG_HOME':str(profile/'config'),'XDG_CACHE_HOME':str(profile/'cache')})
                output.write_bytes(normalize_drawio_svg(exported.read_bytes()));exported.unlink()
                if browser:
                    from .svg_pdf import render_svg_pdf
                    render_svg_pdf(output.read_bytes(),output,browser,run_converter,timeout=self.timeout,cancel=self.cancel)
                shutil.rmtree(profile);drawing.unlink()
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
