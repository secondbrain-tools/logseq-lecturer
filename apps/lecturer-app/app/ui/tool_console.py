"""Interactive tool console — modal Toplevel that streams runtime tool output.

Provides a thread-aware entrypoint so both the synchronous ``artifacts/ui.py`` path
and the potentially threaded ``opening.py`` path can use the same UI code.
Parameterized on tool name and label so any runtime tool (upload, lint, etc.)
can reuse the same console UI.
"""

from __future__ import annotations

import threading
import tkinter as tk
from tkinter import ttk
from typing import Any

from app.presentation.remote_upload import ToolResult, run_tool


class ToolConsole:
    """Modal dialog that runs a runtime tool and streams its output live."""

    def __init__(
        self,
        parent: tk.Misc,
        tool_path: str,
        args: list[str],
        tool_label: str,
    ):
        self._tool_path = tool_path
        self._args = args
        self._tool_label = tool_label

        self._result: ToolResult | None = None
        self._done = threading.Event()

        self._toplevel = tk.Toplevel(parent)
        self._toplevel.title(tool_label)
        self._toplevel.geometry("680x460")
        self._toplevel.resizable(True, True)
        self._toplevel.transient(parent)

        # Make modal
        self._toplevel.grab_set()

        self._build_ui()
        self._start_tool()

    # ------------------------------------------------------------------ #
    # UI construction
    # ------------------------------------------------------------------ #

    def _build_ui(self):
        top = self._toplevel
        top.columnconfigure(0, weight=1)
        top.rowconfigure(1, weight=1)

        # Header label
        self._header = tk.Label(
            top,
            text=f"Running: {self._tool_label}…",
            anchor="w",
            padx=8,
            pady=4,
        )
        self._header.grid(row=0, column=0, sticky="ew")

        # Scrolled text area for streaming output
        text_frame = tk.Frame(top)
        text_frame.grid(row=1, column=0, sticky="nsew", padx=8, pady=(0, 8))
        text_frame.rowconfigure(0, weight=1)
        text_frame.columnconfigure(0, weight=1)

        self._output_text = tk.Text(
            text_frame,
            wrap="word",
            state="disabled",
            font=("TkFixedFont", 9),
            bg="#1e1e1e",
            fg="#d4d4d4",
            insertbackground="#d4d4d4",
        )
        self._output_text.grid(row=0, column=0, sticky="nsew")

        scrollbar = ttk.Scrollbar(
            text_frame, orient="vertical", command=self._output_text.yview
        )
        scrollbar.grid(row=0, column=1, sticky="ns")
        self._output_text.configure(yscrollcommand=scrollbar.set)

        # Tag for error styling
        self._output_text.tag_configure("error", foreground="#f44747")
        self._output_text.tag_configure("success", foreground="#6a9955")

        # Button bar
        btn_frame = tk.Frame(top)
        btn_frame.grid(row=2, column=0, sticky="ew", padx=8, pady=(0, 8))

        self._retry_btn = ttk.Button(
            btn_frame, text="Retry", command=self._on_retry, state="disabled"
        )
        self._retry_btn.pack(side="left", padx=(0, 8))

        self._continue_btn = ttk.Button(
            btn_frame, text="Continue", command=self._on_continue, state="disabled"
        )
        self._continue_btn.pack(side="left")

        # Bind Enter to Continue
        top.bind("<Return>", lambda _e: self._on_continue())
        top.bind("<KP_Enter>", lambda _e: self._on_continue())

        # Close → act as Continue
        top.protocol("WM_DELETE_WINDOW", self._on_continue)

    # ------------------------------------------------------------------ #
    # Tool lifecycle
    # ------------------------------------------------------------------ #

    def _start_tool(self):
        self._retry_btn.configure(state="disabled")
        self._continue_btn.configure(state="disabled")
        self._clear_output()
        self._append_line(
            f"$ {self._tool_path} {' '.join(self._args)}\n"
        )

        thread = threading.Thread(target=self._run_tool_thread, daemon=True)
        thread.start()

    def _run_tool_thread(self):
        result = run_tool(
            self._tool_path,
            self._args,
            on_line=lambda line: self._toplevel.after(0, self._append_line, line),
        )
        self._toplevel.after(0, self._on_tool_done, result)

    def _on_tool_done(self, result: ToolResult):
        self._result = result
        if result.success:
            self._header.configure(
                text=f"{self._tool_label} — completed"
            )
            self._append_line("", tag="success")
            self._append_line(f"  {self._tool_label} succeeded", tag="success")
            self._continue_btn.configure(state="normal")
            self._continue_btn.focus_set()
        else:
            self._header.configure(
                text=f"{self._tool_label} failed (exit code {result.returncode})"
            )
            self._append_line("", tag="error")
            self._append_line(result.error, tag="error")
            self._retry_btn.configure(state="normal")
            self._continue_btn.configure(state="normal")
            self._continue_btn.focus_set()
        self._done.set()

    def _on_retry(self):
        self._start_tool()

    def _on_continue(self):
        self._done.set()
        self._toplevel.destroy()

    # ------------------------------------------------------------------ #
    # Output helpers
    # ------------------------------------------------------------------ #

    def _clear_output(self):
        self._output_text.configure(state="normal")
        self._output_text.delete("1.0", tk.END)
        self._output_text.configure(state="disabled")

    def _append_line(self, text: str, tag: str = ""):
        self._output_text.configure(state="normal")
        self._output_text.insert(tk.END, text + "\n", tag)
        self._output_text.see(tk.END)
        self._output_text.configure(state="disabled")

    # ------------------------------------------------------------------ #
    # Public API for callers
    # ------------------------------------------------------------------ #

    def wait_result(self) -> ToolResult | None:
        """Block until the user clicks Continue or closes the window."""
        self._toplevel.wait_window()
        return self._result


def run_tool_console_blocking(
    tool_path: str,
    args: list[str],
    tool_label: str,
    *,
    root_widget=None,
    timeout: float = 120,
) -> ToolResult | None:
    """Create and run the tool console, blocking until the user proceeds.

    Thread-aware: if called from a non-main thread, the Toplevel creation is
    marshalled to the main thread via ``root_widget.after()`` and the worker
    blocks on a ``threading.Event``.  When called from the main thread, the
    window is created directly and ``wait_window()`` is used.
    """
    # Detect whether we're on the main thread (tkinter runs on the thread that
    # created the root widget, so we check via winfo_exists which is safe to
    # call from any thread in practice, but we use a simpler heuristic).
    try:
        root_widget.winfo_exists()
    except tk.TclError:
        root_widget = None

    if root_widget is None:
        # No GUI available — caller should use non-interactive run_tool
        return None

    # Check if we're on the main thread by comparing thread identities.
    # tkinter widgets are tied to the thread that created the root.
    is_main = threading.current_thread() is threading.main_thread()

    if is_main:
        # Main thread — create and run directly
        console = ToolConsole(root_widget, tool_path, args, tool_label)
        return console.wait_result()
    else:
        # Worker thread — marshal to main thread
        result_holder: list[ToolResult | None] = [None]
        ready_event = threading.Event()

        def _on_main():
            console = ToolConsole(root_widget, tool_path, args, tool_label)
            result_holder[0] = console.wait_result()
            ready_event.set()

        root_widget.after(0, _on_main)
        ready_event.wait()
        return result_holder[0]
