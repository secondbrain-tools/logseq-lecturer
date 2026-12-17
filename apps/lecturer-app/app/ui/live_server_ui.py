"""Tk controls for the in-process manifest preview server."""
import tkinter as tk
from pathlib import Path
import webbrowser
from app.presentation.native_preview import NativePreviewService
from app.presentation.opening import publication_identity

class LiveServerUI:
    def __init__(self,app_instance,export_dir_var,log_text,auto_generator,on_status=lambda running,url:None):
        # on_status(running, url) updates the window's Preview status item.
        self.app=app_instance;self.export_dir=export_dir_var;self.log_text=log_text;self.auto_generator=auto_generator;self.on_status=on_status;self.live_server=None;self._processor=None
    def toggle_live_server(self):
        if self.is_live_server_running():self.stop_live_server()
        else:self.start_live_server()
    def start_live_server(self):
        try:
            self._processor=self.app.uiCalls.processor()
            self.live_server=NativePreviewService(self._processor.publisher,sessions=self._processor.sessions).start()
            self.app.uiCalls.preview_wakeups.add(self.live_server)
            self.auto_generator.live_server=self.live_server
            self.update_live_server_status()
            self.log_text.insert(tk.END,'Live preview started: '+self.live_server.url+'\n')
        except Exception as error:
            self.stop_live_server();self.log_text.insert(tk.END,'Live preview failed: '+str(error)+'\n')
    def stop_live_server(self):
        if self.live_server is not None:
            self.live_server.close()
            self.app.uiCalls.preview_wakeups.discard(self.live_server)
        self.live_server=None;self._processor=None;self.auto_generator.live_server=None
        self.update_live_server_status()
    def is_live_server_running(self):return self.live_server is not None and self.live_server.server is not None
    def update_live_server_for_new_directory(self):
        if self.is_live_server_running():
            directory = self.export_dir.get()
            publisher = self.live_server.publisher
            if (publisher.root != self.app.yaml_config.get_artifact_root(directory)
                    or publisher.build_writer.root.parent != Path(directory).absolute()):
                self.stop_live_server()
                self.start_live_server()
    def update_live_server_status(self):
        running=self.is_live_server_running();self.on_status(running,self.live_server.url if running else None)
    def open_in_browser(self):
        if self.is_live_server_running():webbrowser.open(self.live_server.url)
    def ensure_live_server_for_current_selection(self):
        self.update_live_server_for_new_directory()
        if not self.is_live_server_running():self.start_live_server()
        if not self.is_live_server_running():raise RuntimeError('PREVIEW_START_FAILED')
        return self.live_server.publisher.root
    def preview_presentation(self,identity,config):
        self.ensure_live_server_for_current_selection()
        url=self.live_server.open_publication(publication_identity(identity),enabled_runtimes=self.app.yaml_config.get_artifact_enabled_runtimes());webbrowser.open(url);return url
    def copy_server_url(self):
        if self.is_live_server_running():self.app.clipboard_clear();self.app.clipboard_append(self.live_server.url)
