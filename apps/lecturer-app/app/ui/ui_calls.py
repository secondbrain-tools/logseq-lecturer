from contextlib import contextmanager
from functools import partial
from pathlib import Path
from dataclasses import replace

from app.logseq.gateway import NativeGateway, Endpoint, GatewayError
from app.logseq.repository import NativeRepository
from app.logseq.selection import NativeSelection
from app.artifacts.published import reader
from app.config import YamlConfig
from app.processor import Processor
from app.template_architecture import TemplateCatalog, ArtifactType
from app.template_architecture.native_resources import intrinsic_roots
from app.application import catalog as catalog_use_cases, generation

from app.artifacts.locations import AutomaticClaims
from app.artifacts.models import ArtifactStore
from app.performance import ContentCache
from app.ui.run_progress import RunProgress
from threading import RLock


class UiCalls:

    def __init__(self, yaml_config: YamlConfig, app_state=None):
        self.yaml_config = yaml_config
        connection=yaml_config.config['logseq']
        self.gateway=NativeGateway(Endpoint(connection['url'],connection['token']))
        self.repository=NativeRepository(self.gateway)
        self.selection=None
        self.last_connection_error=None
        self.logseq_client=self.gateway
        self.build_cache=ContentCache();self._selection_lock=RLock()
        # Composition-owned wakeup source shared across processor instances:
        # in-process preview services register here and receive committed
        # identity+revision notifications after successful pointer replacement.
        self.preview_wakeups=set()
        
        # Initialize or accept app_state
        if app_state is None:
            from app.state import AppState
            default_export_dir = yaml_config.config.get("output-dir", "")
            self.app_state = AppState.load_from_file(default_export_dir)
        else:
            self.app_state = app_state

        self.artifact_store = self._artifact_store(self.app_state.export_directory)

    def is_connected(self, *, observation_interval=0) -> bool:
        try:
            connection=self.yaml_config.config['logseq']
            self.gateway.reconfigure(Endpoint(connection['url'],connection['token']))
            try:session=self.gateway.session
            except GatewayError:session=self.gateway.connect()
            if not observation_interval or not self.gateway.recently_observed(session, observation_interval):
                self.gateway.assert_current(session)
            self.last_connection_error=None
            return True
        except (GatewayError,ValueError) as error:
            self.last_connection_error=str(error)
            self.selection=None
            return False

    def get_last_connection_error(self):
        return self.last_connection_error

    @staticmethod
    def _sort_case_insensitive(items):
        return sorted(items,key=lambda value:value.casefold())

    def _catalog(self):
        if self.selection is None or self.selection.session!=self.gateway.session:
            self.selection=NativeSelection(self.repository).refresh()
        return self.selection

    def workspace_pages(self, identity):
        from app.logseq.snapshot import SnapshotAcquirer
        from app.authoring.boundary import validate_model
        from app.authoring.resolver import SettingsResolver
        from app.authoring.structure import build_publication
        from app.authoring.native_adapter import NativeAdapter
        from app.authoring.projects import planned_pages
        snapshot=SnapshotAcquirer(self.repository,target='presentation').capture_once(identity)
        structure=build_publication(snapshot)
        profile=NativeAdapter(snapshot).node(snapshot.profile)[0] if snapshot.profile is not None else None
        settings=SettingsResolver(structure.publication,target='presentation',profile=profile)
        plan=validate_model(snapshot,['presentation'],settings_for=settings,metadata_only=True,
                            structure=structure).plans['presentation']
        return [page for page in planned_pages(plan.roots) if page.get('projectKey')]

    def reload_schema(self):
        schema=self.repository.reload_schema()
        with self._selection_lock:
            self.selection=None
            self.build_cache.clear()
        return schema

    def refresh_selection(self):
        selection=NativeSelection(self.repository).refresh()
        self.install_selection(selection)
        return selection

    def install_selection(self,selection):
        with self._selection_lock:
            self.gateway.assert_current(selection.session,validate_host=False)
            self.selection=selection

    def cached_selection_label(self, key):
        """A watcher notification must never refresh the selection catalog."""
        selection = self.selection
        option = selection.options.get(key) if selection is not None else None
        return option.label if option else None

    def selection_label(self,key,group=False):
        return self._catalog().option(key,group=group).label

    def get_presentation_groups(self):
        return list(self._catalog().groups)

    def get_publish_pages(self,publish_type,group_names=None):
        return self._catalog().publications(publish_type,group_names)

    def get_publication_raw(self,key):
        identity=NativeSelection.identity(key)
        if identity.graph_uuid!=self.gateway.session.graph_uuid:raise ValueError('SELECTION_GRAPH_MISMATCH')
        return self.repository.pull_uuids([identity.publication_uuid]).get(identity.publication_uuid)

    def template_watch_roots(self):
        return (*self.yaml_config.get_template_root_directories(absolute=True), *intrinsic_roots())

    def template_catalog(self):
        return TemplateCatalog.discover_native(self.yaml_config.get_template_root_directories(absolute=True))

    def get_presets(self):
        return catalog_use_cases.presets(self.template_catalog())

    def get_template_groups(self):return self.get_presets()

    def get_desktop_composition_choices(self):
        return catalog_use_cases.desktop_choices(self.template_catalog())

    def _templates(self,target):
        return catalog_use_cases.desktop_choices(self.template_catalog())[2][target]

    def get_presentation_templates(self):return self._templates('presentation')
    def get_typst_templates(self):return self._templates('document')
    def get_document_templates(self):return self.get_typst_templates()

    def selected_keys(self,state=None):
        state=state or self.app_state
        if state.get_publish_type() != 'group':
            return list(state.selected_presentations)
        # NativeSelection treats an empty group filter as all Lectures.
        groups = list(state.selected_groups)
        return self.refresh_selection().publications(group_keys=groups) if groups else []

    def _artifact_store(self, directory):
        root = self.yaml_config.get_artifact_root(directory)
        return ArtifactStore(publisher=reader(root, directory or self.yaml_config.config['output-dir']))

    def processor(self,state=None,*,auto_update=None):
        state=state or self.app_state
        root=self.yaml_config.get_artifact_root(state.export_directory)
        output_directory=state.export_directory or self.yaml_config.config['output-dir']
        active = self.artifact_store.publisher
        if active.root != root or active.build_writer.root.parent != Path(output_directory).absolute():
            self.artifact_store = self._artifact_store(output_directory)
        return Processor(self.repository,root,template_roots=self.yaml_config.get_template_root_directories(absolute=True),config=self.yaml_config.config,build_cache=self.build_cache,output_directory=output_directory,verified_files=self.artifact_store.publisher.verified_files,auto_update=auto_update)

    def logseq_graph_name(self):
        """Best-effort Logseq graph name for deep links; None when unknown."""
        try:path=self.gateway.session.graph_path
        except Exception:return None
        parts=[p for p in str(path or '').replace('\\','/').split('/') if p]
        if not parts:return None
        name=parts[-1]
        if '.' in name and len(parts)>1:name=parts[-2]
        return name.removeprefix('logseq_db_') or None

    def generate(self,progress_callback,app_state=None,*,cancel=None,steps=None):
        return self._generate(progress_callback,app_state,cancel=cancel,changed_only=True,steps=steps)

    def generate_for_preview(self, identity, progress_callback, state, *, steps=None):
        preview_state = replace(
            state,
            selected_type="Presentation",
            selected_presentations=[identity],
            presentation_only=True,
            document_only=False,
            change_typst_template=False,
        )
        return self.generate(progress_callback, preview_state, steps=steps)

    def generate_incremental(self,progress_callback,app_state=None,*,cancel=None,steps=None):
        return self._generate(progress_callback,app_state,cancel=cancel,changed_only=True,steps=steps)

    def _claim_automatic(self, claims, state, keys):
        root = self.yaml_config.get_artifact_root(state.export_directory)
        claims.select(root, map(NativeSelection.identity, keys))

    @contextmanager
    def automatic_session(self, keys):
        claims = AutomaticClaims()
        try:
            self._claim_automatic(claims, self.app_state, keys)
            yield partial(self.generate_automatic, claims=claims)
        finally:
            claims.close()

    def generate_automatic(self, progress_callback, app_state, *, cancel, completed, update=None, claims=None):
        def available(result):
            completed(result)
            self._refresh_outputs([result.job.identity], [result])
        return self._generate(progress_callback, app_state, cancel=cancel, changed_only=True,
                              on_presentation=available, auto_update=update, claims=claims)

    def _generate(self,progress_callback,app_state=None,*,cancel=None,changed_only=False,steps=None,
                  on_presentation=None, auto_update=None, claims=None):
        """Export the selected Lectures. ``progress_callback(percent, message)`` gets every message with
        the start of the current step as its percent; ``steps`` gets a ``RunStep`` whenever a step begins
        (suite-distribution, "Show the progress of a desktop generation")."""
        state=app_state or self.app_state
        valid,message=state.is_valid_for_generation()
        if not valid:
            if claims is not None and not state.has_selection():
                # The worker has finished the previous export and can give up its locks.
                claims.close()
            raise ValueError(message)
        keys=self.selected_keys(state)
        if claims is not None:
            self._claim_automatic(claims, state, keys)
        processor=self.processor(state, auto_update=auto_update) if auto_update else self.processor(state)
        request=replace(generation.request_from_state(state,keys),changed_only=changed_only)
        outcomes=generation.generate(request,processor,label=self.selection_label,progress=progress_callback,
                                     run=RunProgress(len(keys),request.outputs),steps=steps,cancel=cancel,
                                     require_option=lambda key:self._catalog().option(key),on_presentation=on_presentation)
        results=[outcome.result for outcome in outcomes]
        exported=[NativeSelection.identity(outcome.key) for outcome in outcomes]
        self._refresh_outputs(exported, results)
        if getattr(state,'active_workspace',''):
            # Retain the source even if the group subsequently loses this Lecture.
            index=dict(self.app_state.workspace_deliveries)
            for identity in exported:
                entry=self.artifact_store.get(identity)
                if entry:
                    record=dict(workspace=state.active_workspace,source=state.workspace_source,
                                directory=str(Path(state.export_directory).absolute()),lecture=identity.key,
                                delivery=entry.generation_id)
                    index['|'.join((state.active_workspace,state.workspace_source,record['directory'],identity.key))]=record
            self.app_state.workspace_deliveries=index
        return results

    def _refresh_outputs(self, exported, results):
        if exported:
            # Preview resolves the committed output independently of the browser index.
            for service in list(self.preview_wakeups):
                try:service.notify_commit(exported[-1],results[-1].generation.pointer['revision'])
                except Exception:pass
            self.artifact_store.refresh_entries(exported)

    def save_state(self):
        """Save the current AppState to file"""
        return self.app_state.save_to_file()
