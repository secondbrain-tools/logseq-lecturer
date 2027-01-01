"""Metadata preflight and assets, with optional repeat-read consistency checks."""
from dataclasses import dataclass,replace
from time import monotonic
from collections.abc import Mapping
from app.performance import timed_step,report_progress
from app.contracts import immutable
from app.authoring.boundary import validate_model
from app.authoring.native_adapter import NativeAdapter
from app.authoring.structure import PublicationStructure, build_publication
from app.authoring.resolver import SettingsResolver
from app.authoring.figures import register_figures
from app.authoring.contents import plan_contents
from app.authoring.citations import scoped_registry
from app.authoring.styling import color
from app.authoring.logos import LogoBlock,used_blocks
from app.authoring.content import ContentParser
from app.authoring.models import ContentPart,InvalidField,Presence
from app.authoring.diagnostics import Diagnostic,DiagnosticReport,PreflightError
from app.template_architecture.materializer import TemplateMaterializer
from .assets import NativeAssetReader,SnapshotAsset,address_request,native_asset_request
from .snapshot import SnapshotAcquirer,Dependency
from .native import NativeDataError,fingerprint

@dataclass(frozen=True)
class AssetSelection:
    requests:tuple
    aliases:Mapping
    inline:tuple

def required_assets(plan,snapshot,logos=()):
    """Only rendered parts, logos and an active custom source style can require IO."""
    by_uuid={row['uuid']:row for row in snapshot.entities.values()};requests=[];aliases={}
    mermaid = plan.generated.get('mermaid', {})
    owners = {}
    def value(address,owner):
        if not isinstance(address,str):raise NativeDataError('ASSET_ADDRESS_REQUIRED',owner)
        uuid=address[2:-2] if address.startswith('[[') and address.endswith(']]') else address
        native=by_uuid.get(uuid)
        request=native_asset_request(native,owner) if native and ':logseq.property.asset/type' in native else address_request(address,owner)
        requests.append(request);aliases[address]=request.identity;aliases[request.identity]=request.identity;aliases[request.logical_address]=request.identity
        return request
    def part(part,owner):
        if part.kind.value not in ('image','video','diagram'):return
        identity=part.asset_identity
        if identity in mermaid:
            owners.setdefault(identity, set()).add(owner)
            return
        if identity.startswith('graph-file:'):request=value(identity.removeprefix('graph-file:'),owner)
        elif identity.startswith('url:'):request=value(identity.removeprefix('url:'),owner)
        elif identity in by_uuid:request=value(identity,owner)
        else:raise NativeDataError('ASSET_IDENTITY_UNAVAILABLE',owner)
        if request.identity!=identity:raise NativeDataError('ASSET_IDENTITY_MISMATCH',owner)
    def visit(node):
        owner=node.source.source_uuid
        for p in (*node.source.parts,*node.settings.get('__caption_parts__',())):part(p,owner)
        background=node.settings.get('__background__')
        if background:
            part(ContentPart(background['kind'],asset_identity=background['assetIdentity']),background['sourceUuid'])
        for child in (*node.children,*node.notes):visit(child)
    for node in plan.roots:visit(node)
    for logo in logos:part(ContentPart('image',asset_identity=logo.asset),logo.source_uuid)
    if plan.roots:
        root=plan.roots[0]
        if root.settings.get('sources.enabled') and root.settings.get('sources.style')=='custom':value(root.settings.get('sources.styleCustom'),root.source.source_uuid)
    inline = tuple(SnapshotAsset(key, key, 'mermaid', key.removeprefix('mermaid:'),
                                 mermaid[key].encode(), tuple(sorted(uuids)))
                   for key, uuids in owners.items())
    return AssetSelection(tuple(requests),immutable(aliases),inline)

def logo_blocks(snapshot):
    """Decode the snapshot's Logo blocks; each holds exactly one image."""
    adapter, parser, result = NativeAdapter(snapshot), ContentParser(snapshot, metadata_only=True), []
    for row in snapshot.logos:
        fields = adapter.node(row)[0].fields
        parts = parser.parts(row, heading=False)
        images = [part for part in parts if part.kind.value in ('image', 'diagram')]
        if len(images) != 1 or any(part not in images and (part.kind.value != 'markdown' or part.text.strip()) for part in parts):
            raise NativeDataError('LOGO_SINGLE_IMAGE_REQUIRED', row['uuid'])

        def choice(key):
            field = fields.get(key)
            if isinstance(field, InvalidField):
                raise NativeDataError(field.code, row['uuid'], field=key)
            return field.value if field is not None and field.state == Presence.VALUE else 'all'

        result.append(LogoBlock(row['uuid'], images[0].asset_identity, choice('logo_use'), choice('logo_slides')))
    return tuple(result)

@dataclass(frozen=True)
class PreparedTarget:
    snapshot:object
    publication:object
    profile:object
    composition:object
    resources:object
    resolver:object
    plan:object
    aliases:Mapping
    report:DiagnosticReport
    logos:tuple=()
    metadata:object=None

@dataclass(frozen=True)
class _Preflight:
    target: str
    metadata: object
    profile: object
    composition: object
    captured: object
    resolver: SettingsResolver
    logos: tuple
    selection: AssetSelection
    structure: PublicationStructure


class TargetSnapshotBuilder:
    def __init__(self,repository,composition_resolver,*,resolver_factory=None,asset_reader=None,materializer=None,timeout=180,max_attempts=3,fallback_preset=None,verify_consistency=False):
        if not 0<timeout<=300 or not 1<=max_attempts<=5:raise ValueError('TARGET_SNAPSHOT_BOUNDS_INVALID')
        self.resolver_factory = resolver_factory
        self.verify_consistency=verify_consistency;self.fallback_preset=fallback_preset;self.repository=repository;self.compositions=composition_resolver;self.reader=asset_reader or NativeAssetReader();self.materializer=materializer or TemplateMaterializer();self.timeout=timeout;self.max_attempts=max_attempts
    def prepare(self,identity,target,*,request=None,cancel=None,workspace=None,implementation=None,updated_metadata=None, reuse_cache=None):
        deadline=monotonic()+self.timeout;session=self.repository.gateway.session
        def budget(*, validate_host=True):
            if monotonic()>=deadline:raise NativeDataError('SNAPSHOT_TIMEOUT',identity.publication_uuid)
            if validate_host and not self.repository.gateway.in_export:
                with timed_step(target + ': check Logseq graph'):
                    self.repository.gateway.assert_current(session,cancel=cancel,validate_host=True)
            else:
                self.repository.gateway.assert_current(session,cancel=cancel,validate_host=False)
        def acquire():
            # capture_once opens a read pass that checks the host on entry and exit.
            budget(validate_host=False)
            remaining=deadline-monotonic()
            return SnapshotAcquirer(self.repository,target=target,timeout=max(.01,remaining)).capture_once(identity,session=session,cancel=cancel)
        for attempt in range(self.max_attempts):
            if self.verify_consistency:report_progress(f'{target}: consistency attempt {attempt+1}/{self.max_attempts}')
            if updated_metadata is not None and not self.verify_consistency and attempt == 0:
                budget(validate_host=False)
                if updated_metadata.session != session or updated_metadata.identity != identity:
                    raise NativeDataError('SNAPSHOT_GRAPH_MISMATCH', identity.publication_uuid)
                metadata = updated_metadata
                report_progress(target + (': replanned from observed outline' if metadata.replanned else ': reused snapshot with confirmed text edit'))
            else:
                with timed_step(target+': read document, properties and references'):
                    metadata=acquire()
            preflight = self._preflight(metadata, target, request, implementation, reuse_cache,
                                        confirmed=metadata is updated_metadata)
            selection = preflight.selection
            # With no asset requests the next host boundary is target acceptance.
            budget(validate_host=bool(selection.requests))
            try:
                with timed_step(f'{target}: read assets ({len(selection.requests)})'):
                    assets=self.reader.capture(metadata.session,selection.requests)
            except NativeDataError as error:
                if error.code=='ASSET_ACQUISITION_CHANGED':continue
                raise
            if self.verify_consistency:
                with timed_step(target+': reread document for consistency'):
                    after=acquire()
                if after.fingerprint!=metadata.fingerprint:continue
                budget(validate_host=bool(selection.requests))
                with timed_step(target+': verify asset consistency'):
                    confirmed=self.reader.capture(metadata.session,selection.requests)
                if [(v.identity,v.sha256) for v in assets]!=[(v.identity,v.sha256) for v in confirmed]:continue
            result = self._finish(preflight, assets, attempt, workspace, cancel, deadline, implementation)
            budget()
            self._save_settings(target, result.resolver, implementation, reuse_cache)
            return result
        raise NativeDataError('SNAPSHOT_UNSTABLE',identity.publication_uuid,target=target)

    def _preflight(self, metadata, target, request, implementation, reuse_cache, *, confirmed):
        identity = metadata.identity
        with timed_step(target+': build publication structure'):
            structure=build_publication(metadata)
        profile=None;profile_diagnostics=()
        if metadata.profile is not None:profile,profile_diagnostics=NativeAdapter(metadata).node(metadata.profile)
        with timed_step(target+': resolve settings and validate metadata'):
            if self.compositions is None:
                self.compositions = self.resolver_factory()
            composition=self.compositions.resolve_native(structure.publication,profile=profile,request=request,fallback_preset=self.fallback_preset,requested_output=target)
            resolver=SettingsResolver(structure.publication,target=target,profile=profile,template_defaults=composition.authoring_defaults,theme_tokens=composition.theme_tokens)
            settings_key = ('resolved-settings', target, implementation)
            resolver.enable_reuse(reuse_cache.get(settings_key) if confirmed and reuse_cache is not None else None)
            resolver.theme()
            boundary=validate_model(metadata,[target],settings_for=resolver,metadata_only=True,structure=structure)
            if profile_diagnostics:
                issues=tuple(Diagnostic(d.code,identity.graph_uuid,identity.publication_uuid,d.source_uuid,target=target,severity=d.severity,message=d.message) for d in profile_diagnostics)
                DiagnosticReport(issues).raise_if_errors()
        plan=plan_contents(register_figures(boundary.plans[target]));logos=used_blocks(target,logo_blocks(metadata),corner=any(token.name=='logo-corner' for token in composition.theme_tokens))
        if target == 'presentation':
            from app.application.presentation_services import validate_references
            from app.authoring.browser_layout import browser_data
            def panes(nodes):
                for node in nodes:
                    if node.source.kind=='browser-pane':
                        yield browser_data(node)
                    yield from panes(node.children)
            validate_references([dict(id=m.id, service=m.service,
                web=m.is_presentation_runtime and bool(m.start or m.health_url))
                for m in composition.runtimes], list(panes(plan.roots)), identity.publication_uuid)
        selection=required_assets(plan,metadata,logos)
        if plan.generated.get('citation_order') and not (plan.roots and plan.roots[0].settings.get('sources.enabled')):raise NativeDataError('SOURCES_DISABLED',identity.publication_uuid,target=target)
        with timed_step(target+': capture template resources'):
            captured=self.materializer.capture(composition)
        return _Preflight(target, metadata, profile, composition, captured, resolver, logos, selection, structure)

    @staticmethod
    def _finish(preflight, assets, attempt, workspace, cancel, deadline, implementation):
        metadata, target = preflight.metadata, preflight.target
        resolver, selection = preflight.resolver, preflight.selection
        profile, composition = preflight.profile, preflight.composition
        captured, logos = preflight.captured, preflight.logos
        if selection.inline:
            assets = (*assets, *selection.inline)
        dependencies=metadata.dependencies+tuple(Dependency('asset',a.identity,a.sha256) for a in assets)
        accepted=replace(metadata,attempts=attempt+1,assets=assets,dependencies=dependencies,fingerprint=fingerprint({'metadata':metadata.fingerprint,'assets':[(a.identity,a.sha256) for a in assets]}))
        with timed_step(target+': validate content and format bibliography'):
            # Capture only adds assets and their dependencies to the same outline.
            # Bind its publication to the accepted fingerprint, then parse again
            # against the actual captured assets, including aliases and captions.
            publication = replace(preflight.structure.publication, snapshot_fingerprint=accepted.fingerprint)
            boundary = validate_model(accepted, [target], settings_for=resolver,
                                      structure=replace(preflight.structure, publication=publication))
            plan=plan_contents(register_figures(boundary.plans[target]));csl=None
            if plan.roots and plan.roots[0].settings.get('sources.style')=='custom':
                address=plan.roots[0].settings.get('sources.styleCustom');asset_id=selection.aliases.get(address);csl=next((a.data for a in assets if a.identity==asset_id),None)
            plan=scoped_registry(plan,workspace=workspace,custom_csl=csl,cancel=cancel,timeout=min(120,max(.01,deadline-monotonic())),implementation=implementation)
        return PreparedTarget(accepted,boundary.publication,profile,composition,captured,resolver,plan,selection.aliases,boundary.report,logos,metadata)

    @staticmethod
    def _save_settings(target, resolver, implementation, reuse_cache):
        if reuse_cache is not None:
            reuse_cache.put(('resolved-settings', target, implementation), resolver.resolved_snapshot())
            if resolver.reused:
                report_progress(f'{target}: reused {resolver.reused} settings results')

    def prepare_confirmed(self, identity, snapshots, *, requests, implementation, cancel, reuse_cache,
                          check_at_publication=False):
        """Prepare the requested projections from one edit and the captured session's local assets."""
        if self.verify_consistency:
            raise ValueError('CONSISTENCY_REQUIRES_FULL_CAPTURE')
        session = self.repository.gateway.session
        deadline = monotonic() + self.timeout

        def check(host=False):
            if monotonic() >= deadline:
                raise NativeDataError('SNAPSHOT_TIMEOUT', identity.publication_uuid)
            self.repository.gateway.assert_current(session, cancel=cancel, validate_host=host)

        def check_graph(stage):
            with timed_step('Both outputs: check Logseq graph before ' + stage):
                with self.repository.gateway.measure_identity() as timing:
                    check(host=True)
            if 'uuid' in timing:
                report_progress(
                    f"Graph before {stage}: DB type {timing['db'] * 1000:.0f} ms, "
                    f"UUID query {timing['uuid'] * 1000:.0f} ms, "
                    f"other requests {timing['other']}, shared calls {timing['shared']}"
                )

        pending = {}
        for target, metadata in snapshots.items():
            check()
            if metadata.session != session or metadata.identity != identity:
                raise NativeDataError('SNAPSHOT_GRAPH_MISMATCH', identity.publication_uuid)
            report_progress(target + (': replanned from observed outline' if metadata.replanned else ': reused snapshot with confirmed text edit'))
            pending[target] = self._preflight(metadata, target, requests.get(target), implementation,
                                              reuse_cache, confirmed=True)
        if not check_at_publication and any(item.selection.requests for item in pending.values()):
            check_graph('assets')
        assets = {}
        for target, item in pending.items():
            check()
            with timed_step(f'{target}: read assets ({len(item.selection.requests)})'):
                assets[target] = self.reader.capture(session, item.selection.requests)
        prepared = {}
        for target, item in pending.items():
            check()
            prepared[target] = self._finish(item, assets[target], 0, None, cancel, deadline, implementation)
        if check_at_publication:
            check()
        else:
            check_graph('acceptance')
        for target, result in prepared.items():
            self._save_settings(target, result.resolver, implementation, reuse_cache)
        return prepared
