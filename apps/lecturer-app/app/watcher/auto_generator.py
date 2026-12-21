"""One debounced worker: dependency changes schedule fresh native exports."""
from copy import deepcopy
from app.application.settings import watcher_ms
from threading import Event,RLock,Thread
from time import monotonic
from .page_monitor import PageMonitor
from .template_monitor import TemplateMonitor

class AutoGenerator:
    def __init__(self,ui_calls,yaml_config,live_server=None,is_live_server_running_func=None):
        self.ui_calls=ui_calls;self.yaml_config=yaml_config;self.live_server=live_server;self.is_enabled=False;self.generation_in_progress=False;self.status_change_callback=None;self.run_callback=None;self.last_error=None;self.results=[];self.lock=RLock();self.stop=Event();self.wake=Event();self.cancel=Event();self.thread=None;self.revision=0;self.pending_at=0
        self.reasons=[]
        self.page_monitor=PageMonitor(ui_calls,yaml_config.config);self.template_monitor=TemplateMonitor(yaml_config.config)
        self.page_monitor.change_callback=self.on_pages_changed;self.template_monitor.change_callback=self.on_templates_changed
        self.page_monitor.error_callback=self._error;self.template_monitor.error_callback=self._error
    def _notify(self):
        if self.status_change_callback:self.status_change_callback()
    def _report(self,event,payload=None):
        # Run events for the desktop window: started, progress, completed, failed (called on this worker).
        if self.run_callback:
            self.run_callback(event,payload)
    def _error(self,error):
        self.last_error=str(error)
        # A disconnected/old graph read invalidates work in flight. It cannot
        # publish merely because its last successful dependency poll was old.
        if getattr(error,'code','').startswith('NATIVE_'):self.cancel.set()
        self._notify()
    def enable(self):
        if self.is_enabled:return
        valid,message=self.ui_calls.app_state.is_valid_for_generation()
        if not valid:raise ValueError(message)
        keys=self.ui_calls.selected_keys()
        if not keys:raise ValueError('NO_NATIVE_PUBLICATIONS_SELECTED')
        self.stop=Event();self.wake=Event();self.cancel=Event();self.is_enabled=True
        with self.lock:
            self.reasons=[]
        self.thread=Thread(target=self._run,args=(self.stop,),daemon=True);self.thread.start()
        self.page_monitor.start_monitoring(keys);self.template_monitor.start_monitoring(self.yaml_config.get_template_root_directories(absolute=True));self.invalidate('Auto-generate was turned on')
    def disable(self):
        self.is_enabled=False;self.stop.set();self.cancel.set();self.wake.set();self.page_monitor.stop_monitoring();self.template_monitor.stop_monitoring()
        if self.thread:self.thread.join(timeout=2)
        self._notify()
    def invalidate(self,*reasons):
        # Each run reports why it started (suite-foundation, "Start automatic updates only for relevant changes").
        if not self.is_enabled:
            return
        with self.lock:
            self.reasons.extend(reason for reason in reasons if reason and reason not in self.reasons)
            self.revision+=1
            self.pending_at=monotonic()
            self.cancel.set()
            self.wake.set()
    def _label(self,key):
        try:
            return self.ui_calls.selection_label(key)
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
        self.invalidate(*reasons)
    def on_templates_changed(self,changed):
        self.invalidate('Templates changed')
    def update_monitored_presentations(self):
        # The poller resolves the current selection on its own worker. UI events
        # must not discover groups or join a network-bound monitoring thread.
        if self.is_enabled:
            self.invalidate('The selection changed')
    def generate_if_needed(self,*_,**__):self.invalidate()
    def reload_config(self):
        if self.is_enabled:self.disable();self.enable()
    def _run(self,stop):
        done=0
        while not stop.is_set():
            self.wake.wait(.25);self.wake.clear()
            with self.lock:
                revision=self.revision;delay=max(.01,watcher_ms(self.yaml_config.config, 'debounce-delay-ms')/1000);remaining=delay-(monotonic()-self.pending_at)
            if revision==done:continue
            if remaining>0:stop.wait(min(.25,remaining));self.wake.set();continue
            if stop.is_set():break
            with self.lock:
                self.cancel=Event();cancel=self.cancel;state=deepcopy(self.ui_calls.app_state);revision=self.revision
                reasons=self.reasons
                self.reasons=[]
            self.generation_in_progress=True;self._notify()
            self._report('started','; '.join(reasons) or None)

            def progress(_percent,message=None,cancel=cancel):
                if message and not cancel.is_set():
                    self._report('progress',message)
            try:
                automatic = getattr(self.ui_calls, 'generate_automatic', None)
                if automatic is None:
                    results=self.ui_calls.generate_incremental(progress,app_state=state,cancel=cancel)
                else:
                    results=automatic(progress, state, cancel=cancel, completed=self.results.append)
                if not cancel.is_set():
                    self.results.extend(results)
                    self.last_error=None
                    self._report('completed',results)
            except Exception as error:
                if not cancel.is_set():
                    self.last_error=str(error)
                    self._report('failed',error)
            finally:
                if cancel.is_set():
                    # A superseded run's reasons still explain the run that replaces it.
                    with self.lock:
                        self.reasons=reasons+[reason for reason in self.reasons if reason not in reasons]
                done=revision;self.generation_in_progress=False;self._notify()
    @property
    def status(self):return 'disabled' if not self.is_enabled else 'generating' if self.generation_in_progress else 'monitoring (native dependencies, templates)'
