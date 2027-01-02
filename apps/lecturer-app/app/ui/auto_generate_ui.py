"""The "Auto-generate on change" switch and its status text (F9)."""
from queue import Empty, SimpleQueue
from threading import Thread

STATUS_TEXT = {
    "disabled": "Off",
    "generating": "Generating…",
    "monitoring (polling only)": "Polling for changes",
}


class AutoGenerateUI:
    def __init__(self, app_instance, auto_generator, view, export_dir_var, publish_type_var, app_state, ui_calls):
        """``view`` holds ``auto_generate_var`` (the switch) and ``auto_generate_status`` (its text)."""
        self.app = app_instance
        self.auto_generator = auto_generator
        self.view = view
        self.export_dir = export_dir_var
        self.publish_type = publish_type_var
        self.app_state = app_state
        self.ui_calls = ui_calls

        # Tk's after() can block a worker until the UI thread responds.
        self._events = SimpleQueue()
        self.app.after(25, self._drain_events)
        self.auto_generator.status_change_callback = self._on_auto_generator_status_change
        self.auto_generator.run_callback = self._on_run_event
        self._last_failure = None

    def toggle_auto_generate(self, *, watch_only=False):
        """Toggle auto-generate functionality on/off"""
        if getattr(self,'_toggling',False):return
        if not self.auto_generator.is_enabled:
            # Enable auto-generation
            presentations = self.app_state.selected_groups if self.app_state.get_publish_type()=='group' else self.app_state.selected_presentations
            export_dir = self.export_dir.get()

            # The switch is enabled only when Generate is ready; this guards a stale click.
            if not presentations or not export_dir:
                self.update_auto_generate_button_state()
                self.app.show_status("Select what to publish and an output folder before turning on auto-generate.")
                return

        enable=not self.auto_generator.is_enabled
        self._toggling=True
        def done(error):
            self._toggling=False
            if not error:
                # Remember the user's choice for the next start; closing does not come through here.
                self.app_state.auto_generate=enable
                if not enable:
                    self._last_failure = None
            self.update_auto_generate_button_state()
            if error:
                from app.ui.failure_text import failure
                self.app.show_status(failure("Auto-generate", error))
        def run():
            error=None
            try:
                if enable and watch_only:self.auto_generator.enable(watch_only=True)
                elif enable:self.auto_generator.enable()
                else:self.auto_generator.disable()
            except Exception as caught:error=caught
            if getattr(self.app,'stop_thread',False):
                self.auto_generator.disable()
                return
            self.app.after(0,done,error)
        Thread(target=run,daemon=True).start()

    def update_auto_generate_button_state(self):
        """Show the generator's status as the switch position and a text (not colour)."""
        status = self.auto_generator.status
        self.view.auto_generate_var.set(status != "disabled")
        text = STATUS_TEXT.get(status, "Watching for changes" if status.startswith("monitoring") else status)
        failed = self._last_failure is not None and status.startswith("monitoring")
        if failed:
            text = f"Last update failed at {self._last_failure}"
        self.view.auto_generate_status.config(text=text)
        link = getattr(self.view, "auto_generate_log_link", None)
        if link is not None:
            if failed:
                link.pack(side="right", before=self.view.auto_generate_status, padx=(6, 0))
            else:
                link.pack_forget()
        # Starting a worker changes the status label, not artifact availability.
        if status != 'generating':
            self.app.update_readiness()

    def _drain_events(self):
        if getattr(self.app, 'stop_thread', False):
            return
        try:
            for _ in range(100):
                try:
                    event, payload = self._events.get_nowait()
                except Empty:
                    break
                if event == 'status':
                    self.update_auto_generate_button_state()
                else:
                    self._show_run_event(event, payload)
        finally:
            if not getattr(self.app, 'stop_thread', False):
                self.app.after(25, self._drain_events)

    def _on_auto_generator_status_change(self):
        self._events.put(('status', None))

    def _on_run_event(self, event, payload=None):
        self._events.put((event, payload))

    def _show_run_event(self, event, payload):
        """Log, Problems and the switch status for an automatic run
        (suite-distribution, "Report automatic generations")."""
        from datetime import datetime
        from app.application.diagnostics import problem_groups
        from app.authoring.diagnostics import PreflightError
        from app.ui.failure_text import describe
        log = self.app.log_text
        if event == "unchanged":
            log.insert("end", f"{datetime.now():%H:%M:%S} · Logseq saved a block in “{payload}”. "
                       "Watched content unchanged. No export started.\n")
            return
        if event == "started":
            log.heading("Auto-generate")
            if isinstance(payload, str):
                # Why this run started (suite-foundation, "Start automatic updates only for relevant changes").
                log.insert("end", f"{payload}\n")
            return
        elif event == "progress":
            log.insert("end", f"{payload}\n")
            # A log line changes no action state. Rechecking readiness here
            # verifies both outputs on Tk and blocks the next worker callback.
            return
        elif event == "completed":
            when = datetime.now().strftime("%H:%M:%S")
            groups = problem_groups(d for result in (payload or ())
                                     for d in getattr(getattr(result, "report", None), "diagnostics", ()))
            count = self.app._show_problems(groups, when)
            log.outcome(f"Completed at {when} · " + (f"{count} problem{'' if count == 1 else 's'}" if count else "no problems"))
            self._last_failure = None
            self.app.refresh_artifacts()
            self.app.after_automatic_run(failed=False)
        elif event == "failed":
            now = datetime.now()
            diagnostics = payload.report.diagnostics if isinstance(payload, PreflightError) else ()
            log.details(f"Auto-generate failed: {describe(payload)}", str(payload))
            self.app._show_problems(problem_groups(diagnostics), now.strftime("%H:%M:%S"), failed=True)
            log.outcome(f"Failed at {now:%H:%M:%S}")
            self._last_failure = f"{now:%H:%M}"
            self.app.after_automatic_run(failed=True)
            if getattr(payload, 'code', None) in ('NATIVE_GRAPH_CHANGED', 'AUTO_GENERATE_IN_USE'):
                self.app.show_status(describe(payload))
        self.update_auto_generate_button_state()

    def get_selected_presentations(self):
        """Get list of currently selected presentations"""
        if self.app_state.selected_type == "Publication Group":
            # Get presentations from selected groups in app state
            presentations = []
            for group_name in self.app_state.selected_groups:
                # Get presentations for this group
                group_presentations = self.ui_calls.get_publish_pages(
                    self.publish_type.get(), [group_name]
                )
                presentations.extend(group_presentations)
            return presentations
        else:
            # Return directly selected presentations from app state
            return self.app_state.selected_presentations.copy()

    def on_selection_changed(self):
        """Called when user changes presentation/template selection"""
        if self.auto_generator.is_enabled:
            self.auto_generator.update_monitored_presentations()

