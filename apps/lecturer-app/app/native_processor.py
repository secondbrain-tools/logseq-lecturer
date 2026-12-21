"""One native production pipeline for manual, grouped and incremental exports."""
from dataclasses import dataclass,replace
from pathlib import Path
from functools import partial
from tempfile import TemporaryDirectory
from uuid import uuid4
from time import monotonic
import hashlib,io,json,re
from copy import deepcopy
from PIL import Image
from app.contracts import immutable,load_contracts
from app.logseq.native import NativeDataError,fingerprint,plain
from app.logseq.gateway import GatewayError
from app.logseq.decoding import NativeDecoder
from app.logseq.snapshot import SnapshotAcquirer
from app.logseq.target_snapshot import TargetSnapshotBuilder
from app.authoring.models import Target
from app.authoring.diagnostics import Diagnostic,DiagnosticReport,PreflightError,notice_severity
from app.authoring.boundary import locate_all
from app.authoring.serialization import model_bytes,model_data
from app.authoring.styling import ExportClock
from app.artifacts.current_build import BuildUpdateIncomplete,CurrentBuildWriter,ExplicitBuildWriter
from app.artifacts.publisher import GenerationPublisher,graph_key,sha
from app.artifacts.lifecycle import OutputLifecycle,target_fingerprint
from app.config import keep_generations, output_filename_max_length, output_layout
from app.artifacts.direct import DirectPublisher
from app.artifacts.published import DirectOutput
from app.template_architecture import TemplateCatalog,TemplateCompositionResolver,TemplateMaterializer,TemplateDefaults
from app.template_architecture.input_resources import bind_native_inputs
from app.template_architecture.materializer import check_declared_resources
from app.renderer.resource_bundle import snapshot_bundle
from app.renderer.presentation import EMPTY_DELIVERY, PresentationRenderer, bind_delivery
from app.renderer.typst_renderer import DocumentRenderer
from app.renderer.browser import browser_pane,browser_data
from app.renderer.composition_static import staged_composition
from app.media.converters import NativeMediaProcessor
from app.media.math import render_math,math_identity
from app.compiler import compiler_version,CompilerError
from app.template_architecture.resolver import TemplateArchitectureError
from app.compiler_process import compile_bounded,read_font_faces
from app.presentation.sessions import RuntimeSessionService
from app.presentation.session_specs import capture_runtime_spec
from app.performance import ContentCache,ObservedMetadata,implementation_digest,export_progress,timed_step,report_progress

TARGETS=('presentation','document')

def _error_code(error):
    """The code of a failed target: the error's own, or the one that leads the text of a composition error."""
    code=getattr(error,'code',None)
    if code is None and isinstance(error,TemplateArchitectureError):
        leading=re.match(r'[A-Z]+(?:_[A-Z]+)+(?=:|$)',str(error))
        code=leading and leading.group()
    return code or 'TARGET_INPUT_INVALID'


class JobCancellation:
    def __init__(self,external,seconds):
        if not 0<seconds<=1800:raise ValueError('JOB_TIMEOUT_INVALID')
        self.external=external;self.deadline=monotonic()+seconds
    def is_set(self):return self.external is not None and self.external.is_set() or monotonic()>=self.deadline

@dataclass(frozen=True)
class ExportResult:
    generation:object
    job:object
    report:DiagnosticReport
    desired_fingerprints:object

    @property
    def build(self):
        return self.generation.build

@dataclass(frozen=True)
class ExportInputs:
    """Constants read once per export, never retained between export jobs."""
    implementation_sha256:str
    renderer_sha256:str
    compiler:object

@dataclass(frozen=True)
class TargetBuild:
    prepared:object
    composition:object
    captured:object
    media:object
    files:object
    metadata:object
    desired:str
    runtime_spec_sha:str|None=None
    payload:object=None
    renderer_diagnostics:tuple=()
    metadata_reads:tuple=()

def animated(plan):
    """Whether a block of the plan sets an animation, which a PDF shows without motion."""
    fields={f['key']:f['path'] for f in load_contracts()['authoring-contract.json']['fields']}
    def visit(node):
        own=any(fields.get(key,'').startswith(('reveal.','sequence.','transition.','diagram.')) for key in node.source.fields)
        return own or any(visit(child) for child in (*node.children,*node.notes))
    return any(visit(node) for node in plan.roots)

def composition_diagnostics(identity,target,notices):
    """Diagnostics for the notices of a resolved composition (generation-notices).

    A notice ``CODE: artifact`` keeps its code and names the artifact as a parameter, and
    ``THEME_TOKEN_UNKNOWN: theme / token / template`` names those three;
    any other notice is reported as ``COMPOSITION_NOTICE``.
    """
    result=[]
    for notice in notices:
        code,separator,artifact=notice.partition(': ')
        if separator and code=='ARTIFACT_TARGET_INAPPLICABLE':
            result.append(Diagnostic(code,identity.graph_uuid,identity.publication_uuid,target=target,severity='warning',message=artifact,params={'artifact':artifact}))
        elif separator and code=='THEME_TOKEN_UNKNOWN':
            theme,rest=artifact.split(' / ',1);token,template=rest.rsplit(' / ',1)
            result.append(Diagnostic(code,identity.graph_uuid,identity.publication_uuid,target=target,severity='warning',message=artifact,params={'theme':theme,'token':token,'template':template}))
        else:result.append(Diagnostic('COMPOSITION_NOTICE',identity.graph_uuid,identity.publication_uuid,target=target,severity='warning',message=notice))
    return result

def _font_error(code,declaration,path,**more):
    error=NativeDataError(code,detail=declaration.artifact+' / '+declaration.family+' / '+path.rsplit('/',1)[-1])
    error.params={'artifact':declaration.artifact,'family':declaration.family,'file':path.rsplit('/',1)[-1],**more}
    return error


def bind_image_tokens(tokens,themes,bundle):
    """Location in the output of each declared image token; None while it is unset.

    The file must be declared by the Theme that sets the token, be captured and be an SVG, PNG or
    JPEG image (neutral-default-theme, "Fill a Template's image tokens from files of the Theme").
    """
    declared={theme.id:theme.include_paths or () for theme in themes};result={}
    for token in tokens:
        if token.type!='image':continue
        result[token.name]=None
        if token.value is None:continue
        path=f'themes/{token.theme}/{token.value}'
        problem='UNDECLARED' if token.value not in declared[token.theme] else 'MISSING' if path not in bundle else None if _is_logo(token.value,bundle[path]) else 'UNSUPPORTED'
        if problem:
            error=NativeDataError('THEME_TOKEN_FILE_'+problem,detail=f'{token.theme} / {token.name} / {token.value}')
            error.params={'theme':token.theme,'token':token.name,'file':token.value};raise error
        result[token.name]=path
    return result


def _is_logo(name,data):
    suffix=Path(name).suffix.lower()
    try:
        if suffix=='.svg':
            from xml.etree.ElementTree import iterparse
            return next(iterparse(io.BytesIO(data),('start',)))[1].tag.rsplit('}',1)[-1]=='svg'
        if suffix not in ('.png','.jpg','.jpeg'):return False
        with Image.open(io.BytesIO(data),formats=('PNG','JPEG')) as image:image.verify()
        return True
    except (OSError,ValueError,SyntaxError,StopIteration,Image.DecompressionBombError):return False


def bind_font_families(declarations,bundle,read_faces=read_font_faces):
    """Faces of each declared family, read from its captured files (ship-fonts-with-themes).

    Raises FONT_FILE_MISSING, FONT_FILE_UNSUPPORTED or FONT_FAMILY_MISMATCH before anything is rendered.
    """
    from app.authoring.styling import FontFace
    if not declarations:return {}
    with TemporaryDirectory(prefix='lecturer-font-files-') as directory:
        local={}
        for declaration in declarations:
            for path in declaration.files:
                if path not in bundle:raise _font_error('FONT_FILE_MISSING',declaration,path)
                copy=Path(directory)/(str(len(local))+Path(path).suffix.lower());copy.write_bytes(bundle[path]);local[path]=copy
        faces=read_faces(list(local.values()))
        result={}
        for declaration in declarations:
            found=[]
            for path in declaration.files:
                read=faces[str(local[path].resolve())]
                if len(read)!=1:raise _font_error('FONT_FILE_UNSUPPORTED',declaration,path)
                family,weight,style=read[0]
                if family!=declaration.family:raise _font_error('FONT_FAMILY_MISMATCH',declaration,path,found=family)
                found.append(FontFace(family,int(weight),style,path))
            result[declaration.family]=tuple(found)
    return result


def document_font_files(families,family,bundle):
    """The files of the PDF's family in the Document's workspace, one directory per file's family."""
    return {'resources/theme-fonts/0/'+face.path.rsplit('/',1)[-1]:bundle[face.path] for face in families.get(family,())}


def font_directories(generated):
    return sorted({name.rsplit('/',1)[0] for name in generated if name.startswith('resources/theme-fonts/')})


def build_notices(identity,target,build):
    """Diagnostics for the notices of a renderer, with their severity."""
    result=[]
    for notice in build.renderer_diagnostics:
        result.append(Diagnostic(notice['code'],identity.graph_uuid,identity.publication_uuid,notice.get('nodeUuid'),notice.get('field'),target,notice_severity(notice['code']),params=notice.get('params') or {}))
    return result

class NativeProcessor:
    def __init__(self,repository,artifact_root,*,template_roots,cache_root=None,session_root=None,config=None,catalog=None,on_commit=None,build_cache=None,output_directory=None,verified_files=None,explicit_directory=None):
        self.repository=repository;self.gateway=repository.gateway;self.config=deepcopy(dict(config or {}))
        self.include_graph, self.hierarchy_depth = output_layout(self.config)
        # An Explicit build location exists only in direct mode (suite-foundation, "Place a Current build in an Explicit build location").
        if explicit_directory is not None and keep_generations(self.config):raise NativeDataError('EXPLICIT_LOCATION_WITH_HISTORY')
        self.direct = not keep_generations(self.config) and (output_directory is not None or explicit_directory is not None)
        self.root=Path(artifact_root).absolute();self.cache_root=Path(cache_root or self.root/'.resource-cache').absolute()
        self.session_root=Path(session_root or self.root.parent/'.lecturer-sessions').absolute()
        self.template_roots=tuple(Path(p).absolute() for p in template_roots);self._catalog=catalog;self._sessions=None
        verify_hashes = self.config.get('development', {}).get('verify-hashes', False)
        if explicit_directory is not None:
            build_writer=ExplicitBuildWriter(explicit_directory,self.root,max_pdf_title_length=output_filename_max_length(self.config),
                                             verified_files=verified_files,verify_hashes=verify_hashes)
        else:
            build_writer=CurrentBuildWriter(output_directory,self.root,graph_label=self._graph_label,
                                            max_pdf_title_length=output_filename_max_length(self.config),
                                            verified_files=verified_files,
                                            verify_hashes=verify_hashes) if output_directory is not None else None
        self.publisher=GenerationPublisher(self.root,cache_roots=[self.cache_root],session_validator=self._session_valid,on_commit=on_commit,build_writer=build_writer,verify_hashes=verify_hashes)
        self.materializer = TemplateMaterializer(cache_dir=self.cache_root, verify_hashes=verify_hashes,
                                                verify_cache_object=self.publisher.verify_cache_object)
        self.build_cache=build_cache if build_cache is not None else ContentCache()

    def _graph_label(self):
        return Path(self.gateway.session.graph_path).name
    def _session_valid(self,epoch,graph_uuid):
        session=self.gateway.session
        if (session.epoch,session.graph_uuid)!=(epoch,graph_uuid):return False
        self.gateway.assert_current(session);return True
    @property
    def catalog(self):
        return self._catalog if self._catalog is not None else TemplateCatalog.discover_native(self.template_roots)
    @property
    def composition_resolver(self):
        return TemplateCompositionResolver(self.catalog,TemplateDefaults(template=self.config.get('templates',{}).get('default-template') or 'suite-default'))
    @property
    def sessions(self):
        if self._sessions is None:
            frontend=self.config.get('presentation-frontend',{})
            self._sessions=RuntimeSessionService(self.session_root,self.publisher,environment=self.config.get('env',{}),domains=frontend.get('domains',{}))
        return self._sessions
    def _check(self,job,cancel):
        if cancel is not None and cancel.is_set():raise NativeDataError('GENERATION_CANCELLED')
        with self.publisher.lock(job.identity) as root:self.publisher.check_job(job,root)
    @staticmethod
    def _consistent(header,prepared):
        dependencies={(d.kind,d.identity):d.sha256 for d in header.dependencies}
        reference_fingerprints={item.snapshot.slide_reference_fingerprint for item in prepared.values()}
        if len(reference_fingerprints)>1:return False
        for item in prepared.values():
            for dependency in item.snapshot.dependencies:
                key=(dependency.kind,dependency.identity)
                if key in dependencies and dependencies[key]!=dependency.sha256:return False
                dependencies[key]=dependency.sha256
        return True
    def _media(self,prepared,*,cancel=None):
        files={};media={};settings=self.config.get('tools',{});drawio=settings.get('drawio',{})
        processor=NativeMediaProcessor(self.root/'.media-cache',ffmpeg=settings.get('ffmpeg','ffmpeg'),drawio=drawio.get('executable'),drawio_version=drawio.get('version'),timeout=self.config.get('media-timeout-seconds',90),cancel=cancel,chromium=settings.get('chromium'))
        for asset in prepared.snapshot.assets:
            if cancel is not None and cancel.is_set():raise NativeDataError('GENERATION_CANCELLED')
            if asset.kind=='csl':files['resources/inputs/'+asset.sha256+'.csl']=asset.data;continue
            if asset.kind in ('png','jpg','jpeg','gif','webp'):
                try:
                    with Image.open(io.BytesIO(asset.data)) as image:
                        if image.width>16384 or image.height>16384:raise NativeDataError('MEDIA_SIZE_UNQUALIFIED',asset.owner_uuids[0])
                        image.verify()
                except NativeDataError:raise
                except (OSError,ValueError,Image.DecompressionBombError) as error:raise NativeDataError('IMAGE_BYTES_INVALID',asset.owner_uuids[0]) from error
                path='assets/'+asset.sha256+'.'+asset.kind;files[path]=asset.data;value={'url':path,'path':path}
                if prepared.plan.target==Target.DOCUMENT and asset.kind in ('gif','webp'):
                    derivative=processor.convert(asset,thumbnail=(16384,16384));document='assets/'+derivative.sha256+'.png';files[document]=derivative.path.read_bytes();value['documentPath']=document
            elif asset.kind in ('svg','drawio'):
                derivative=processor.convert(asset,all_layers=asset.kind=='drawio');path='assets/'+derivative.sha256+'.svg';data=derivative.path.read_bytes();files[path]=data;value={'url':path,'path':path,'svgBytes':data}
                if prepared.plan.target==Target.DOCUMENT:
                    document=processor.convert(asset,all_layers=asset.kind=='drawio',document_svg=True)
                    if document.path.suffix=='.pdf':
                        document_path='assets/'+document.sha256+'.pdf';files[document_path]=document.path.read_bytes();value['documentPath']=document_path
            elif asset.kind in ('mp4','webm','mov'):
                derivative=processor.convert(asset,browser_video=prepared.plan.target==Target.PRESENTATION);extension='webm' if prepared.plan.target==Target.PRESENTATION else 'png';path='assets/'+derivative.sha256+'.'+extension;files[path]=derivative.path.read_bytes();value={'url':path,'path':path,'documentPath':path}
            else:raise NativeDataError('MEDIA_KIND_UNQUALIFIED',asset.owner_uuids[0])
            media[asset.identity]=value
        for alias,identity in prepared.aliases.items():
            if identity in media:media[alias]=media[identity]
        def visit(node):
            for part in (*node.source.parts,*node.settings.get('__caption_parts__',())):
                if part.kind.value!='math':continue
                identity=math_identity(part.text,part.block)
                if identity in media:continue
                if cancel is not None and cancel.is_set():raise NativeDataError('GENERATION_CANCELLED')
                result=render_math(part.text,block=part.block,cache=self.root/'.math-cache',isolated=True,cancel=cancel,timeout=self.config.get('compiler-timeout-seconds',120));path='assets/'+result['sha256']+'.svg';files[path]=result['data'];media[identity]={'url':path,'path':path,'em':result['em']}
            for child in (*node.children,*node.notes):visit(child)
        for node in prepared.plan.roots:visit(node)
        return immutable(media),immutable(files)
    def _tools(self,prepared):
        settings=self.config.get('tools',{});drawio=settings.get('drawio',{})
        return NativeMediaProcessor(self.root/'.media-cache',ffmpeg=settings.get('ffmpeg','ffmpeg'),drawio=drawio.get('executable'),drawio_version=drawio.get('version'),timeout=self.config.get('media-timeout-seconds',90),chromium=settings.get('chromium'))
    def _export_inputs(self):
        verify_hashes=self.config.get('development',{}).get('verify-hashes',False)
        application=implementation_digest(verify_hashes=True) if verify_hashes else implementation_digest()
        renderer=application
        if verify_hashes:load_contracts(verify_hashes=True)
        return ExportInputs(application,renderer,compiler_version())

    def _build(self,prepared,clock,*,cancel=None,inputs=None):
        inputs=inputs if inputs is not None else self._export_inputs()
        tools=self._tools(prepared);descriptors=tools.tool_descriptors(prepared.snapshot.assets,document_svg=prepared.plan.target==Target.DOCUMENT)
        metadata=clock.metadata(prepared.plan.publication.root,prepared.plan.roots[0].settings if prepared.plan.roots else {})
        cache_key=fingerprint({'artifactRoot':str(self.root),'sessionRoot':str(self.session_root),'resourceCache':str(self.cache_root),
            'epoch':prepared.snapshot.session.epoch,'snapshot':prepared.snapshot.fingerprint,
            'target':prepared.plan.target.value,'composition':prepared.resources.fingerprint,'config':self.config,
            'implementation':inputs.implementation_sha256,'compiler':inputs.compiler,'tools':descriptors,
            'metadata':{k:v for k,v in metadata.items() if k not in ('exportTimestamp','timezone')}})
        cached=self.build_cache.get(cache_key)
        if isinstance(cached,TargetBuild) and cached.runtime_spec_sha:
            try:self.sessions.specs.get(cached.runtime_spec_sha)
            except (NativeDataError,OSError,ValueError):cached=None
        if isinstance(cached,TargetBuild) and all(cached.metadata.get(k)==metadata.get(k) for k in cached.metadata_reads):
            self.gateway.assert_current(prepared.snapshot.session,cancel=cancel)
            report_progress(prepared.plan.target.value+' — reusing cached build')
            return replace(cached,prepared=prepared,metadata=metadata)
        composition,captured=bind_native_inputs(prepared.composition,prepared.resources,prepared.snapshot,prepared.plan,tools=descriptors,verify_hashes=self.config.get('development',{}).get('verify-hashes',False))
        check_declared_resources(composition,captured)
        if prepared.plan.target==Target.PRESENTATION:staged_composition(composition,captured,prepared.plan)
        with timed_step('Convert media'):
            media,files=self._media(prepared,cancel=cancel)
        if descriptors!=tools.tool_descriptors(prepared.snapshot.assets,document_svg=prepared.plan.target==Target.DOCUMENT):raise NativeDataError('MEDIA_TOOL_CHANGED')
        observed=ObservedMetadata(metadata)
        with timed_step('Render output source'):
            payload,entry,renderer_diagnostics=self._payload(prepared,composition,captured,media,files,clock,observed,EMPTY_DELIVERY)
        if prepared.plan.target==Target.DOCUMENT and animated(prepared.plan):renderer_diagnostics=(*renderer_diagnostics,{'code':'DOCUMENT_ANIMATION_STATIC'})
        desired=target_fingerprint(prepared.plan,composition_fingerprint=captured.fingerprint,resources={**{r.relative_path.as_posix():r.sha256 for r in captured.resources},**{k:sha(v) for k,v in payload.items()}},compiler=inputs.compiler if prepared.plan.target==Target.DOCUMENT else None,metadata=metadata,renderer_sha256=inputs.renderer_sha256,rendered_source=payload['main.typ' if prepared.plan.target==Target.DOCUMENT else 'index.html'])
        spec=None
        if prepared.plan.target==Target.PRESENTATION:
            browsers=[]
            def visit(node):
                if node.source.kind=='browser-pane':browsers.append(browser_data(node))
                for child in (*node.children,*node.notes):visit(child)
            for node in prepared.plan.roots:visit(node)
            spec=self.sessions.specs.put(capture_runtime_spec(composition,captured,browsers=browsers))
        result=TargetBuild(prepared,composition,captured,media,files,metadata,desired,spec,immutable(payload),tuple(renderer_diagnostics),tuple(sorted(observed.reads)))
        # Cache pure products only: retaining PreparedTarget would pin raw video
        # bytes and an obsolete snapshot/session along with every warm entry.
        self.build_cache.put(cache_key,replace(result,prepared=None),size=sum(len(v) for v in payload.values())+sum(r.size for r in captured.resources if r.data is not None))
        return result
    def _payload(self,prepared,composition,captured,media,files,clock,metadata,generation_id):
        plan=prepared.plan;target=plan.target.value;bundle=snapshot_bundle(captured);before=model_bytes(plan)
        from app.authoring.styling import available_families,document_font
        families=available_families(bind_font_families(composition.font_declarations,bundle))
        values=prepared.resolver.theme(families=families)
        theme_resources = {}
        roles = (
            ('stylesheet', 'logo', 'cover', 'edge-stylesheet') if target == 'presentation'
            else ('module', 'page-module', 'heading-module', 'logo', 'cover')
        )
        for theme in composition.themes:
            for role in roles:
                name = theme.resources.get(f'{target}-{role}')
                if name is None:
                    continue
                if not isinstance(name, str) or name not in (theme.include_paths or ()):
                    raise NativeDataError('THEME_RESOURCE_UNDECLARED', f'{theme.id}: {role}')
                path = f'themes/{theme.id}/{name}'
                if path not in bundle:
                    raise NativeDataError('THEME_RESOURCE_MISSING', path)
                theme_resources[role] = path
        images=bind_image_tokens(composition.theme_tokens,composition.themes,bundle)
        from app.authoring.logos import logo_for
        from app.authoring.styling import TokenValue
        values=replace(values,tokens=immutable({**values.tokens,**{name:TokenValue('image',path,json.dumps(path)) for name,path in images.items() if path}}))
        place='documentPath' if target=='document' else 'url'
        blocks=tuple(replace(block,location=media[block.asset].get(place) or media[block.asset]['path']) for block in prepared.logos)
        logos=partial(logo_for,blocks=blocks,theme={**images,'logo':theme_resources.get('logo')})
        if target=='presentation':
            result=PresentationRenderer(media=media,browser_renderer=browser_pane,resource_bundle=bundle).render(
                plan,clock=clock,metadata=metadata,theme=values,
                template_source=bundle[composition.template.entrypoints[target]],interactive=True,
                theme_resources=theme_resources,logo_for=logos,title_slide_styles=composition.template.title_slide_styles,
                slide_variants=composition.template.slide_variants,
                title_slide_style_fallback=composition.title_slide_style_fallback,
                presentation_edge=composition.template.presentation_edge,
                template_name=composition.template.entrypoints[target],template_id=composition.template.id,
                context={'graphKey':graph_key(plan.publication.identity.graph_uuid),
                         'publicationUuid':plan.publication.identity.publication_uuid,'generationId':generation_id})
            source=staged_composition(composition,captured,plan).apply(result.html).encode();entry='index.html';generated={**result.resources,**files,entry:source}
        else:
            result=DocumentRenderer(media=media,resource_bundle=bundle).render(plan,clock=clock,metadata=metadata,theme=values,theme_resources=theme_resources,logo=logos('title','light'),template_id=composition.template.id,template_source=bundle[composition.template.entrypoints[target]])
            generated={**result.resources,**files,'main.typ':result.source.encode()};entry='main.pdf'
            generated.update(document_font_files(families,document_font(values),bundle))
        if before!=model_bytes(plan):raise NativeDataError('RENDERER_MUTATED_PLAN')
        return generated,entry,result.diagnostics
    def _render(self,build,stage,target,clock,job,cancel):
        self._check(job,cancel)
        generated = dict(build.payload)
        entry = 'index.html' if target == 'presentation' else 'main.pdf'
        if target == 'presentation':
            generated[entry] = bind_delivery(generated[entry], build.prepared.plan.publication.identity, stage.generation_id)
        complete=build.captured.with_generated(generated)
        if target=='document':
            workspaces=self.root/'.workspaces';workspaces.mkdir(exist_ok=True)
            with TemporaryDirectory(prefix='compile-',dir=workspaces) as directory:
                workspace=Path(directory)
                with timed_step('Materialize compiler inputs'):
                    self.materializer.materialize_compile_inputs(build.composition,workspace,snapshot=complete)
                with timed_step('Compile PDF'):
                    shipped=font_directories(generated)
                    pdf=compile_bounded(workspace/'main.typ',root=workspace,timestamp=clock.timestamp,cancel=cancel,timeout=self.config.get('compiler-timeout-seconds',120),font_directories=shipped)
            complete=complete.with_generated({'main.pdf':pdf})
        self._check(job,cancel)
        with timed_step('Materialize output files'):
            materialized=self.materializer.materialize(build.composition,stage.directory/target,snapshot=complete, direct_stage=self.direct)
        dependencies=[{'path':target+'/'+f.relative_path.as_posix(),'sha256':f.sha256,'bytes':f.size,'storage':'immutable-cache-link' if f.strategy=='symlink' else 'copy','cacheDigest':f.sha256 if f.strategy=='symlink' else None} for f in materialized.files]
        inputs=[{'kind':d.kind,'identity':d.identity,'sha256':d.sha256} for d in build.prepared.snapshot.dependencies]
        inputs.append({'kind':'composition','identity':'captured-composition','sha256':build.captured.fingerprint})
        if build.runtime_spec_sha:inputs.append({'kind':'composition','identity':'native-runtime-spec','sha256':build.runtime_spec_sha})
        return stage.built_target(target,target+'/'+entry,dependencies,inputs,build.desired)
    @staticmethod
    def _located(diagnostics,prepared):
        """Attach Source locations from each target's captured snapshot."""
        by_target={}
        for d in diagnostics:by_target.setdefault(d.target,[]).append(d)
        located={}
        for target,items in by_target.items():
            item=prepared.get(target)
            for before,after in zip(items,locate_all(getattr(item,'snapshot',None),items)):located[id(before)]=after
        return tuple(located.get(id(d),d) for d in diagnostics)
    def _reusable_target(self, current, target, desired):
        prior = current.manifest['targets'][target]
        if prior.get('inputFingerprint') != desired or prior['status'] not in ('fresh', 'stale'):
            return False
        if self.direct:
            try:
                self.publisher.validate_target(current.directory, current.manifest, target)
            except (OSError, NativeDataError):
                return False
        return True

    def plan(self,identity,*,requested=TARGETS,requests=None,cancel=None,progress=None):
        """Check publication: Capture snapshot and Plan output for the requested enabled outputs.

        Returns the run's located ``DiagnosticReport`` and raises ``PreflightError`` for errors. It
        starts no job and writes no Generation, Current build or artifact store entry.
        """
        with export_progress(progress), timed_step('Check'):
            cancel=JobCancellation(cancel,self.config.get('job-timeout-seconds',300))
            requested=tuple(dict.fromkeys(requested))
            if set(requested)-set(TARGETS):raise NativeDataError('TARGET_REQUEST_INVALID')
            verify_consistency=self.config.get('export',{}).get('verify-consistency',False)
            with timed_step('Read publication settings'):
                header=SnapshotAcquirer(self.repository,verify_consistency=verify_consistency).acquire_header(identity,cancel=cancel)
                root=next(v for v in header.entities.values() if v['uuid']==identity.publication_uuid)
            outputs=NativeDecoder(header).field(root,'outputs');enabled=tuple(outputs['value']) if outputs['state']=='value' else TARGETS
            builder=TargetSnapshotBuilder(self.repository,self.composition_resolver,materializer=self.materializer,fallback_preset=self.config.get('templates',{}).get('default-preset') or None,verify_consistency=verify_consistency)
            prepared={};diagnostics=[]
            for target in (t for t in requested if t in enabled):
                try:
                    with timed_step('Prepare '+target):
                        prepared[target]=builder.prepare(identity,target,request=(requests or {}).get(target),cancel=cancel,implementation=None)
                    diagnostics.extend(prepared[target].report.diagnostics)
                    diagnostics.append(Diagnostic('TEMPLATE_SELECTED',identity.graph_uuid,identity.publication_uuid,target=target,severity='info',message=prepared[target].composition.template.id))
                    diagnostics.extend(composition_diagnostics(identity,target,prepared[target].composition.diagnostics))
                except (NativeDataError,PreflightError,TemplateArchitectureError,CompilerError,OSError) as error:
                    diagnostics.extend(error.report.diagnostics if isinstance(error,PreflightError) else (Diagnostic(_error_code(error),identity.graph_uuid,identity.publication_uuid,getattr(error,'source_uuid',identity.publication_uuid),getattr(error,'field',None),target,message=str(error)[:2000],params=getattr(error,'params',None) or {}),))
            report=DiagnosticReport(tuple(self._located(diagnostics,prepared)))
            report.raise_if_errors()
            return report

    def export(self,identity,*,requested=TARGETS,requests=None,cancel=None,clock=None,changed_only=False,
               progress=None,on_presentation=None):
        with export_progress(progress), timed_step('Export'):
            return self._export(identity, requested=requested, requests=requests, cancel=cancel, clock=clock,
                                changed_only=changed_only, on_presentation=on_presentation)

    def _publish_prepared(self, job, builds, desired, title, clock, cancel):
        renderers = {
            target: lambda stage, name: self._render(builds[name], stage, name, clock, job, cancel)
            for target in job.data['requestedTargets'] if target in builds
        }
        # OutputLifecycle checks the session and job under lock before reuse or rendering.
        if cancel.is_set():
            raise NativeDataError('GENERATION_CANCELLED')
        with timed_step('Publish direct output' if self.direct else 'Publish generation'):
            adapter = DirectPublisher(self.publisher, lambda: self._check(job, cancel)) if self.direct else None
            return OutputLifecycle(self.publisher, publication=adapter).publish(
                job, desired_fingerprints=desired, display_title=title, renderers=renderers,
                created_at=clock.timestamp.isoformat())

    def _finish_failed_job(self, job, cancel, error):
        if cancel.is_set() or getattr(error, 'code', None) in ('GENERATION_CANCELLED', 'NATIVE_CANCELLED'):
            self.publisher.cancel(job)
        elif getattr(error, 'code', None) == 'GENERATION_SUPERSEDED':
            self.publisher.set_state(job, 'superseded')
        else:
            self.publisher.set_state(job, 'failed', diagnostics=[
                {'code': getattr(error, 'code', 'PREFLIGHT_OR_GENERATION_FAILED'), 'message': str(error)[:3000]}])

    def _export(self,identity,*,requested=TARGETS,requests=None,cancel=None,clock=None,changed_only=False,
                on_presentation=None,predecessor=None):
        cancel=JobCancellation(cancel,self.config.get('job-timeout-seconds',300))
        requested=tuple(dict.fromkeys(requested))
        if set(requested)-set(TARGETS):raise NativeDataError('TARGET_REQUEST_INVALID')
        clock=clock or ExportClock.start(timezone_name=self.config.get('timezone','UTC'))
        verify_consistency=self.config.get('export',{}).get('verify-consistency',False)
        with timed_step('Read publication settings'):
            header=SnapshotAcquirer(self.repository,verify_consistency=verify_consistency).acquire_header(identity,cancel=cancel);root=next(v for v in header.entities.values() if v['uuid']==identity.publication_uuid)
        outputs=NativeDecoder(header).field(root,'outputs');enabled=tuple(outputs['value']) if outputs['state']=='value' else TARGETS
        ordered = on_presentation is not None and set(requested) == set(enabled) == set(TARGETS)
        if ordered:
            requested = ('presentation',)
        def config_digest(targets):
            return fingerprint({'config':self.config,'requests':model_data(requests or {}),'requested':targets,
                                'contracts':plain(load_contracts()['manifest']['files'])})
        config_hash = config_digest(requested)
        document_hash = config_digest(('document',)) if ordered else None
        writer = self.publisher.build_writer
        allocated = self.publisher.locations.record(identity) is not None and (writer is None or writer.has_allocation(identity))
        ancestors = self.repository.output_ancestry(root, self.hierarchy_depth, session=header.session, cancel=cancel) if self.hierarchy_depth and not allocated else ()
        placement = (self._graph_label() if self.include_graph else None, ancestors, root.get('title', ''))
        if isinstance(writer,ExplicitBuildWriter):writer.claim(identity)
        job=self.publisher.begin(identity,session_epoch=header.session.epoch,snapshot_id=header.snapshot_id,snapshot_fingerprint=header.fingerprint,config_fingerprint=config_hash,enabled=enabled,requested=requested,placement=placement,
                                 predecessor=predecessor,cancel_event=cancel)
        diagnostics=[];builds={};desired={t:fingerprint(['disabled',identity.key,t]) for t in TARGETS}
        try:
            self.publisher.set_state(job,'acquiring');self._check(job,cancel)
            if enabled:
                with timed_step('Load exporter information and compiler'):
                    inputs=self._export_inputs()
                builder=TargetSnapshotBuilder(self.repository,self.composition_resolver,materializer=self.materializer,fallback_preset=self.config.get('templates',{}).get('default-preset') or None,verify_consistency=verify_consistency)
                for attempt in range(3):
                    if verify_consistency:report_progress(f'Check lecture consistency — attempt {attempt+1}/3')
                    prepared={};diagnostics=[]
                    for target in enabled:
                        try:
                            with timed_step('Prepare '+target):
                                prepared[target]=builder.prepare(identity,target,request=(requests or {}).get(target),cancel=cancel,implementation=inputs.implementation_sha256)
                        except (NativeDataError,PreflightError,TemplateArchitectureError,CompilerError,OSError) as error:
                            issues=error.report.diagnostics if isinstance(error,PreflightError) else (Diagnostic(_error_code(error),identity.graph_uuid,identity.publication_uuid,getattr(error,'source_uuid',identity.publication_uuid),getattr(error,'field',None),target,message=str(error)[:2000],params=getattr(error,'params',None) or {}),)
                            diagnostics.extend(replace(d,severity='warning') if target not in requested else d for d in issues)
                            desired[target]=fingerprint(['unavailable-input',target,header.fingerprint,[d.code for d in issues]])
                    DiagnosticReport(tuple(diagnostics)).raise_if_errors()
                    if not verify_consistency or self._consistent(header,prepared):break
                    header=SnapshotAcquirer(self.repository,verify_consistency=verify_consistency).acquire_header(identity,cancel=cancel);root=next(v for v in header.entities.values() if v['uuid']==identity.publication_uuid)
                    outputs=NativeDecoder(header).field(root,'outputs');enabled=tuple(outputs['value']) if outputs['state']=='value' else TARGETS
                    if not enabled:prepared={};diagnostics=[];break
                else:raise NativeDataError('SNAPSHOT_UNSTABLE',identity.publication_uuid)
                # Every requested target passes model preflight before conversion/materialization.
                for target,item in prepared.items():
                    try:
                        with timed_step('Build '+target):
                            builds[target]=self._build(item,clock,cancel=cancel,inputs=inputs);desired[target]=builds[target].desired
                        diagnostics.extend(item.report.diagnostics)
                        diagnostics.append(Diagnostic('TEMPLATE_SELECTED',identity.graph_uuid,identity.publication_uuid,target=target,severity='info',message=item.composition.template.id))
                        diagnostics.extend(composition_diagnostics(identity,target,item.composition.diagnostics))
                        diagnostics.extend(build_notices(identity,target,builds[target]))
                    except (NativeDataError,PreflightError,TemplateArchitectureError,CompilerError,OSError) as error:
                        issues=error.report.diagnostics if isinstance(error,PreflightError) else (Diagnostic(_error_code(error),identity.graph_uuid,identity.publication_uuid,getattr(error,'source_uuid',identity.publication_uuid),getattr(error,'field',None),target,message=str(error)[:2000],params=getattr(error,'params',None) or {}),)
                        diagnostics.extend(replace(d,severity='warning') if target not in requested else d for d in issues)
                        desired[target]=fingerprint(['unavailable-input',target,item.snapshot.fingerprint,[d.code for d in issues]])
                diagnostics=list(self._located(diagnostics,prepared))
                DiagnosticReport(tuple(diagnostics)).raise_if_errors()
            with self.publisher.lock(identity):
                current = self.publisher.published(identity, verify_files=False)
                same_mode = isinstance(current, DirectOutput) == self.direct
                effective = requested
                if current is not None and same_mode and (changed_only or self.direct):
                    effective = tuple(
                        target for target in requested if target in enabled
                        and not self._reusable_target(current, target, desired[target])
                    )
            accepted_fingerprint=fingerprint({'header':header.fingerprint,'targets':{t:b.prepared.snapshot.fingerprint for t,b in builds.items()}})
            job=self.publisher.bind_snapshot(job,snapshot_id=str(uuid4()),snapshot_fingerprint=accepted_fingerprint,config_fingerprint=config_hash,enabled=enabled,requested=effective)
            title = next(iter(builds.values())).prepared.publication.root.title if builds else root.get('title', '')
            generation = self._publish_prepared(job, builds, desired, title, clock, cancel)
            first = ExportResult(generation, job, DiagnosticReport(tuple(diagnostics)), immutable(desired))
        except BuildUpdateIncomplete:
            raise
        except BaseException as error:
            self._finish_failed_job(job, cancel, error)
            if (ordered and getattr(error, 'code', None) == 'RETAINED_TARGET_UNAVAILABLE'
                    and error.source_uuid == 'document'):
                # Repair needs both targets. Fence this retry against a newer request too.
                return self._export(identity, requested=TARGETS, requests=requests, cancel=cancel,
                                    clock=clock, changed_only=changed_only, predecessor=job)
            raise

        if not ordered or 'document' not in enabled or generation.manifest['targets']['document']['status'] == 'fresh':
            return first
        on_presentation(first)
        report_progress('Presentation available. Updating the Document.')
        try:
            if 'document' not in builds:
                # A non-requested target's preparation errors were warnings in the
                # slide phase. Run Document preflight as required to report them.
                return self._export(identity, requested=('document',), requests=requests, cancel=cancel,
                                    clock=clock, changed_only=changed_only, predecessor=job)
            # Reuse the accepted snapshot, with a new publication sequence and
            # base revision. Only the new job can publish the PDF.
            document = self.publisher.begin(
                identity, session_epoch=header.session.epoch, snapshot_id=job.data['snapshotId'],
                snapshot_fingerprint=accepted_fingerprint, config_fingerprint=document_hash,
                enabled=enabled, requested=('document',), placement=placement,
                predecessor=job, cancel_event=cancel)
            try:
                final = self._publish_prepared(document, builds, desired, title, clock, cancel)
            except BuildUpdateIncomplete:
                raise
            except BaseException as error:
                self._finish_failed_job(document, cancel, error)
                raise
            return replace(first, generation=final, job=document)
        except Exception:
            if not cancel.is_set():
                report_progress('Document update failed. The published Presentation remains available.')
            raise

Processor=NativeProcessor
