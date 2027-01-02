"""One debounced worker: dependency changes schedule fresh native exports."""
from contextlib import ExitStack
from copy import deepcopy
from dataclasses import dataclass, replace
from app.application.settings import watcher_ms
from threading import Condition,Event,RLock,Thread,current_thread
from time import monotonic
from .page_monitor import PageMonitor
from .template_monitor import TemplateMonitor

# Bound both retained block data and the work to replay a burst of edits.
_MAX_CANCELLED_EDITS = 4
# Bound only the idle wait for a reconnect and a stable dependency scan.
_PREVIEW_RECOVERY_SECONDS = 45


@dataclass
class _EditBurst:
    """Pace expensive retries only after consecutive edits prevented publication."""

    key: str
    session: object
    interruptions: int = 0
    retry_at: float = 0.0

    def superseded(self, started):
        self.interruptions += 1
        if self.interruptions >= 2:
            # Use a fixed start-to-start interval. Further input cannot push
            # this deadline back. The configured debounce still applies.
            self.retry_at = started + 1.5


class AutoGenerator:
    def __init__(self,ui_calls,yaml_config,live_server=None,is_live_server_running_func=None,*,change_feed=None):
        self.ui_calls=ui_calls;self.yaml_config=yaml_config;self.live_server=live_server;self.is_enabled=False;self.generation_in_progress=False;self.status_change_callback=None;self.run_callback=None;self.last_error=None;self.results=[];self.lock=RLock();self.stop=Event();self.wake=Event();self.cancel=Event();self.thread=None;self.revision=0;self.pending_at=0
        self.reasons=[]
        self.check_timing=None
        self._preview = Condition(self.lock)
        self._finished = 0
        self._published = None
        self._selection = None
        self._burst = None
        self.page_monitor=PageMonitor(ui_calls,yaml_config.config,change_feed=change_feed);self.template_monitor=TemplateMonitor(yaml_config.config)
        self.page_monitor.notice_status_callback = self._notify
        self.page_monitor.stable_callback = self._resume_after_disconnect
        self.page_monitor.unchanged_callback = lambda key: self._report('unchanged', self._label(key))
        self._retry_selection = None
        self._retry_revision = None
        self.page_monitor.change_callback=self.on_pages_changed;self.template_monitor.change_callback=self.on_templates_changed
        self.page_monitor.error_callback=self._error;self.template_monitor.error_callback=self._error
    def _notify(self):
        if self.status_change_callback:self.status_change_callback()
    def _report(self,event,payload=None):
        # The desktop queues run events and unchanged observations from background threads.
        if self.run_callback:
            self.run_callback(event,payload)
    def _remember_disconnect(self, error, revision):
        code = getattr(error, 'code', '')
        reason = getattr(getattr(self.ui_calls, 'gateway', None), 'last_disconnect', None) or ''
        if code not in ('NATIVE_TIMEOUT', 'NATIVE_DISCONNECTED', 'NATIVE_NOT_CONNECTED', 'NATIVE_SESSION_STALE'):
            return
        if code in ('NATIVE_SESSION_STALE', 'NATIVE_NOT_CONNECTED') and reason and not reason.startswith(
                ('NATIVE_TIMEOUT', 'NATIVE_DISCONNECTED')):
            return
        if code == 'NATIVE_SESSION_STALE' and not reason:
            return
        with self.lock:
            if self.is_enabled and self.revision == revision and self._retry_revision != revision:
                self._retry_selection = self._selection

    def _resume_after_disconnect(self):
        # The regular connection monitor owns reconnect. Only a successful
        # complete observation of the same selection can release one retry.
        with self.lock:
            if self._retry_selection is None or self.generation_in_progress or not self.is_enabled:
                return False
            if self._retry_selection != self._selection_params():
                self._retry_selection = None
                self._preview.notify_all()
                return False
            self.invalidate('Logseq reconnected. Retrying the pending update')
            self._retry_revision = self.revision
            return True

    def _error(self,error):
        self.last_error=str(error)
        # A disconnected/old graph read invalidates work in flight. It cannot
        # publish merely because its last successful dependency poll was old.
        if getattr(error,'code','').startswith('NATIVE_'):
            if self.generation_in_progress and not self.cancel.is_set():
                self._remember_disconnect(error, self.revision)
            self.cancel.set()
        if getattr(error, 'code', None) in ('NATIVE_GRAPH_CHANGED', 'SNAPSHOT_GRAPH_MISMATCH'):
            with self._preview:
                self._retry_selection = None
                self._preview.notify_all()
        if getattr(error, 'code', None) == 'NATIVE_GRAPH_CHANGED':
            self._report('failed', error)
        self._notify()
    def enable(self, *, watch_only=False):
        if self.is_enabled:return
        valid,message=self.ui_calls.app_state.is_valid_for_generation()
        if not valid:raise ValueError(message)
        keys=self.ui_calls.selected_keys()
        if not keys:raise ValueError('NO_NATIVE_PUBLICATIONS_SELECTED')
        with self.lock:
            self.stop=Event();self.wake=Event();self.cancel=Event();self.is_enabled=True
            self.reasons=[]
            self._retry_selection = None
            self._retry_revision = None
            self.check_timing=None
            self._selection = self._selection_params()
            self._published = None
            if watch_only:
                # A Workspace switch should observe the next edit without exporting now.
                self.revision=self._finished=0
                self._burst=None
            else:
                self.invalidate('Auto-generate was turned on')
        session = ExitStack()
        try:
            open_session = getattr(self.ui_calls, 'automatic_session', None)
            automatic = (session.enter_context(open_session(keys)) if open_session
                         else getattr(self.ui_calls, 'generate_automatic', None))
            self.page_monitor.start_monitoring(keys)
            roots = getattr(self.ui_calls, 'template_watch_roots', None)
            self.template_monitor.start_monitoring(
                roots() if roots else self.yaml_config.get_template_root_directories(absolute=True))
            self.thread = Thread(target=self._run, args=(self.stop, session, automatic), daemon=True)
            self.thread.start()
        except Exception:
            session.close()
            self.disable()
            raise
    def disable(self):
        with self._preview:
            self.is_enabled=False;self.stop.set();self.cancel.set();self.wake.set()
            self._preview.notify_all()
        self.page_monitor.stop_monitoring();self.template_monitor.stop_monitoring()
        if self.thread and self.thread is not current_thread() and self.thread.is_alive():self.thread.join(timeout=2)
        self._notify()
    def invalidate(self,*reasons, edit=None):
        # Each run reports why it started (suite-foundation, "Start automatic updates only for relevant changes").
        if not self.is_enabled:
            return
        with self.lock:
            self._retry_selection = None
            if edit is None:
                self._burst = None
            elif (self._burst is None or self._burst.key != edit.key
                  or self._burst.session != edit.session):
                self._burst = _EditBurst(edit.key, edit.session)
            self.reasons.extend(reason for reason in reasons if reason and reason not in self.reasons)
            self.revision+=1
            self.pending_at=monotonic()
            self.cancel.set()
            self.wake.set()
            self._preview.notify_all()
    def _label(self,key):
        try:
            cached = getattr(self.ui_calls, 'cached_selection_label', None)
            if cached is None:
                return self.ui_calls.selection_label(key)
            label = cached(key)
            if label:
                return label
            state = self.page_monitor.tracked_pages.get(key)
            if state:
                uuid = key.rsplit('/', 1)[-1]
                for row in state.outline.values():
                    if row.get('uuid') == uuid:
                        return row.get('title') or key
            return key
        except Exception:
            return key
    def on_pages_changed(self,changed):
        reasons=[]
        for key in changed:
            change=self.page_monitor.changes.get(key)
            if change is None:
                reasons.append('The selection changed')
                continue
            rows,files=change
            label=self._label(key)
            if rows:
                reasons.append(f"{rows} block{'' if rows==1 else 's'} changed in “{label}”"+(' and its files' if files else ''))
            elif files:
                reasons.append(f'Files changed in “{label}”')
            else:
                reasons.append(f'Logseq data changed for “{label}”')
        with self.lock:
            self.check_timing = self.page_monitor.check_timing
            if self.check_timing and self.generation_in_progress:
                label, started, detected = self.check_timing
                self.check_timing = (label + ', previous run active', started, detected)
            previous = self.pending_at
            edit = self.page_monitor.update.edit
            change = self.page_monitor.changes.get(getattr(edit, 'key', None))
            if (getattr(edit, 'session', None) is None or len(changed) != 1
                    or edit.key not in changed or not change or not change[0] or change[1]):
                edit = None
            self.invalidate(*reasons, edit=edit)
            # The notice starts the debounce window. Preserve a newer
            # invalidation (for example a template edit) during the block read.
            if self.check_timing and self.page_monitor.update.edit is not None:
                self.pending_at = max(previous, self.check_timing[1])
    def on_templates_changed(self,changed):
        self.invalidate('Templates changed')
    def _selection_params(self):
        params = getattr(self.ui_calls.app_state, 'to_generation_params', None)
        return deepcopy(params()) if params else None

    def wait_for_presentation(self, state, waiting):
        """Join a pending automatic export or its one reconnect retry."""
        expected = state.to_generation_params()
        with self.lock:
            if not self.is_enabled or (self._finished == self.revision and self._retry_selection != expected):
                return False
            stop = self.stop
        waiting()
        deadline = None
        with self._preview:
            while not stop.is_set():
                if self._published == (self.revision, expected):
                    return True
                if self._finished != self.revision:
                    self._preview.wait()
                    continue
                if self._retry_selection != expected:
                    return False
                # A second export here would use the same disconnected session.
                if deadline is None:
                    deadline = monotonic() + _PREVIEW_RECOVERY_SECONDS
                remaining = deadline - monotonic()
                if remaining <= 0:
                    raise RuntimeError('Logseq did not reconnect in time. Check the connection and try Preview again.')
                self._preview.wait(remaining)
            raise RuntimeError('GENERATION_CANCELLED')

    def _presentation_ready(self, state, revision, result):
        # The slide phase may finish long before the PDF. Never reuse a
        # carried, stale Presentation or one from a superseded request.
        if (state.document_only or state.selected_presentations != [result.job.identity.key]
                or result.generation.manifest['targets']['presentation']['status'] != 'fresh'):
            return
        with self._preview:
            if revision == self.revision and not self.cancel.is_set():
                self._published = (revision, state.to_generation_params())
                self._preview.notify_all()

    def update_monitored_presentations(self):
        # The poller resolves the current selection on its own worker. UI events
        # must not discover groups or join a network-bound monitoring thread.
        with self.lock:
            if self.is_enabled:
                params = self._selection_params()
                if params is not None and params == self._selection:
                    return
                self._selection = params
                self.invalidate('The selection changed')
    def generate_if_needed(self,*_,**__):self.invalidate()
    def reload_config(self):
        if self.is_enabled:self.disable();self.enable()
    def _run(self, stop, session, automatic):
        # A timed-out join must not give away ownership while an old worker
        # is still cancelling its export.
        with session:
            self._work(stop, automatic)

    def _work(self, stop, automatic):
        done=0
        cancelled_observations = ()
        while not stop.is_set():
            self.wake.wait(.25);self.wake.clear()
            with self.lock:
                revision = self.revision
                delay = max(.01, watcher_ms(self.yaml_config.config, 'debounce-delay-ms') / 1000)
                due = self.pending_at + delay
                if self._burst is not None:
                    due = max(due, self._burst.retry_at)
                remaining = due - monotonic()
            if revision==done:continue
            if remaining > 0:
                self.wake.wait(min(.25, remaining))
                self.wake.set()
                continue
            if stop.is_set():break
            with self.lock:
                if revision != self.revision or stop.is_set():
                    continue
                self.cancel=Event();cancel=self.cancel;state=deepcopy(self.ui_calls.app_state);revision=self.revision
                burst = self._burst
                timing, self.check_timing = self.check_timing, None
                # Keep only adjacent raw observations, never nested histories,
                # rendered output or another job's template callbacks.
                observation = self.page_monitor.update
                if cancelled_observations and observation.previous is not cancelled_observations[-1].token:
                    cancelled_observations = ()
                update = replace(observation, superseded=cancelled_observations)
                template_revision = self.template_monitor.revision
                if template_revision is not None:
                    update = replace(update, template_revision=template_revision)
                elif self.template_monitor.is_running:
                    update = replace(update, pending_template_revision=self.template_monitor.pending_revision())
                reasons=self.reasons
                self.reasons=[]
            worker_started = monotonic()
            self.generation_in_progress = True

            def progress(_percent,message=None,cancel=cancel):
                if message and not cancel.is_set():
                    self._report('progress',message)
            try:
                self._notify()
                self._report('started', '; '.join(reasons) or None)
                issue = self.page_monitor.notice_issue
                if issue:
                    progress(0, issue)
                if timing:
                    source, started, detected = timing
                    progress(0, f'Change check ({source}) {detected-started:.2f} s, '
                             f'wait for worker {worker_started-detected:.2f} s, '
                             f'start callbacks {monotonic()-worker_started:.2f} s')
                if automatic is None:
                    results=self.ui_calls.generate_incremental(progress,app_state=state,cancel=cancel)
                else:
                    def available(result):
                        self.results.append(result)
                        self._presentation_ready(state, revision, result)
                        self.page_monitor.resume_polling(update)
                    results=automatic(progress, state, cancel=cancel, completed=available, update=update)
                    if not cancel.is_set():
                        for result in results:
                            self._presentation_ready(state, revision, result)
                if not cancel.is_set():
                    self.results.extend(results)
                    self.last_error=None
                    self._report('completed',results)
            except Exception as error:
                self._remember_disconnect(error, revision)
                if not cancel.is_set():
                    self.last_error=str(error)
                    if getattr(error, 'code', '') == 'NATIVE_NOT_CONNECTED':
                        reason = getattr(getattr(self.ui_calls, 'gateway', None), 'last_disconnect', None)
                        if reason and reason.startswith(('NATIVE_TIMEOUT during logseq.', 'NATIVE_DISCONNECTED during logseq.')):
                            progress(0, f'Logseq connection lost — {reason}')
                    self._report('failed',error)
                    if getattr(error, 'code', None) == 'AUTO_GENERATE_IN_USE' and stop is self.stop:
                        self.disable()
            finally:
                self.page_monitor.resume_polling(update)
                if cancel.is_set() and observation.edit is not None:
                    cancelled_observations = (*cancelled_observations, observation)[-_MAX_CANCELLED_EDITS:]
                else:
                    cancelled_observations = ()
                if cancel.is_set():
                    # A superseded run's reasons still explain the run that replaces it.
                    with self.lock:
                        self.reasons=reasons+[reason for reason in self.reasons if reason not in reasons]
                with self._preview:
                    done = revision
                    if stop is self.stop:
                        if burst is not None and burst is self._burst:
                            published = self._published and self._published[0] == revision
                            if cancel.is_set() and revision != self.revision and not published:
                                burst.superseded(worker_started)
                            else:
                                self._burst = None
                        self._finished = revision
                        self.generation_in_progress = False
                        self._preview.notify_all()
                self._notify()
    @property
    def status(self):
        if not self.is_enabled:
            return 'disabled'
        if self.generation_in_progress:
            return 'generating'
        if self.page_monitor.notice_issue:
            return 'monitoring (polling only)'
        return 'monitoring (native dependencies, templates)'
