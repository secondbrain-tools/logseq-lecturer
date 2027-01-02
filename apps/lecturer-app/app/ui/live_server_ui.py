"""Tk controls for the in-process manifest preview server."""
import tkinter as tk
from threading import current_thread
from pathlib import Path
import webbrowser
from app.presentation.preview_window import PreviewWindow
from app.presentation.native_preview import NativePreviewService
from app.presentation.opening import publication_identity

class LiveServerUI:
    def __init__(self,app_instance,export_dir_var,log_text,auto_generator,on_status=lambda running,url:None):
        # on_status(running, url) updates the window's Preview status item.
        self.app=app_instance;self.export_dir=export_dir_var;self.log_text=log_text;self.auto_generator=auto_generator;self.on_status=on_status;self.live_server=None;self._processor=None
        self._ui_thread = current_thread()
        self.preview_window = PreviewWindow()
        self.parked = {}

    def _server_changed(self, message=None):
        # Preview can start the server on a worker. The connection timer
        # rebuilds this same menu, so each update must run entirely on Tk.
        def refresh():
            self.update_live_server_status()
            if message:
                self.log_text.insert(tk.END, message)

        if current_thread() is self._ui_thread:
            refresh()
        else:
            self.app.after(0, refresh)

    def toggle_live_server(self):
        if self.is_live_server_running():self.stop_live_server()
        else:self.start_live_server()
    def start_live_server(self):
        try:
            self._processor=self.app.uiCalls.processor()
            self.live_server=NativePreviewService(self._processor.publisher,sessions=self._processor.sessions).start()
            self.app.uiCalls.preview_wakeups.add(self.live_server)
            self.auto_generator.live_server=self.live_server
            self._server_changed(f'Live preview started: {self.live_server.url}\n')
        except Exception as error:
            self.stop_live_server(message=f'Live preview failed: {error}\n')

    def stop_live_server(self, *, message=None):
        if self.live_server is not None:
            self.live_server.close()
            self.app.uiCalls.preview_wakeups.discard(self.live_server)
        self.live_server=None;self._processor=None;self.auto_generator.live_server=None
        self._server_changed(message)

    def close_workspaces(self):
        for server in self.parked.values():
            server.close()
            self.app.uiCalls.preview_wakeups.discard(server)
        self.parked.clear()

    def is_live_server_running(self):
        server = self.live_server
        return server is not None and server.server is not None

    def park_workspace(self, directory):
        if self.is_live_server_running():
            previous=self.live_server.publisher.build_writer.root.parent
            if previous==Path(directory).absolute():
                return
            self.parked[previous]=self.live_server
        self.live_server=self.parked.pop(Path(directory).absolute(),None)
        self.auto_generator.live_server=self.live_server
        self.update_live_server_status()

    def update_live_server_for_new_directory(self):
        if self.is_live_server_running():
            directory = self.export_dir.get()
            publisher = self.live_server.publisher
            if (publisher.root != self.app.yaml_config.get_artifact_root(directory)
                    or publisher.build_writer.root.parent != Path(directory).absolute()):
                self.stop_live_server()
                self.start_live_server()
    def update_live_server_status(self):
        server = self.live_server
        running = server is not None and server.server is not None
        self.on_status(running, server.url if running else None)

    def open_in_browser(self):
        if self.is_live_server_running():webbrowser.open(self.live_server.url)
    def ensure_live_server_for_current_selection(self):
        self.update_live_server_for_new_directory()
        if not self.is_live_server_running():self.start_live_server()
        if not self.is_live_server_running():raise RuntimeError('PREVIEW_START_FAILED')
        return self.live_server.publisher.root
    def preview_presentation(self, identity, config, destination):
        from app.presentation.service_catalog import opening_options
        self.ensure_live_server_for_current_selection()
        server = self.live_server
        key = publication_identity(identity)
        if hasattr(self.app,'workspaces'):
            config=self.app.workspaces.opening(key,self.export_dir.get(),config)
        options = dict(enabled_runtimes=self.app.yaml_config.get_artifact_enabled_runtimes(),
                       **opening_options(config, key))
        if destination == "single-window":
            runtime = config.get("presentation-frontend", {}).get("runtime", {})
            if self.preview_window.show(server, key, options, runtime):
                return "Preview opened in Single Window."
        url = server.open_publication(key, **options)
        try:
            accepted = webbrowser.open(url)
        except Exception:
            accepted = False
        if not accepted:
            raise RuntimeError("The default browser could not open Preview.")
        if destination == "single-window":
            return "Chromium unavailable. Preview opened in Browser for this request."
        return "Preview opened in the browser."

    def copy_server_url(self):
        if self.is_live_server_running():self.app.clipboard_clear();self.app.clipboard_append(self.live_server.url)
