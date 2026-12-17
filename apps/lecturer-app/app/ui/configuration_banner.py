"""The configuration banner: each configuration issue in interface words with a link to its Settings page,
Show in Log and Dismiss (F41; critique 2, N19)."""
from collections.abc import Callable
from tkinter import ttk

from app.config import ConfigurationIssue, settings_page_for  # noqa: F401 (settings_page_for is re-exported)
from app.ui import theme

PAGE_TITLES = {"connection": "Connection", "templates": "Templates", "output": "Output",
               "auto-generate": "Auto-generate", "presentation": "Presentation",
               "runtime-options": "Runtime options", "advanced": "Advanced"}
SHOWN = 3  # issues named in the banner; the Log lists all of them


class ConfigurationBanner(ttk.Frame):
    def __init__(self, master, issues: list[ConfigurationIssue], *, open_settings: Callable[[str], object],
                 show_log: Callable[[], object], dismiss: Callable[[], object]):
        super().__init__(master, style="Banner.TFrame", padding=(10, 6))
        count = len(issues)
        self.page = issues[0].page if issues else "connection"
        head = ttk.Frame(self, style="Banner.TFrame", padding=0)
        head.configure(borderwidth=0)
        head.pack(fill="x")
        ttk.Label(head, image=theme.images(self)["dot-warn"], style="Banner.TLabel").pack(side="left", padx=(0, 8))
        self.message = ttk.Label(
            head, style="Banner.TLabel",
            text=f"{count} configuration issue{'' if count == 1 else 's'}. Safe defaults are active for this session.")
        self.message.pack(side="left")
        self.dismiss_button = ttk.Button(head, text="Dismiss", command=dismiss)
        self.show_log = ttk.Button(head, text="Show in Log", command=show_log)
        self.dismiss_button.pack(side="right")
        self.show_log.pack(side="right", padx=(0, 8))
        self.issue_labels, self.links = [], []
        for issue in issues[:SHOWN]:
            row = ttk.Frame(self, style="Banner.TFrame", padding=(22, 2, 0, 0))
            row.configure(borderwidth=0)
            row.pack(fill="x")
            label = ttk.Label(row, text=issue.message, style="Banner.TLabel", wraplength=560, justify="left")
            label.pack(side="left", anchor="w")
            link = ttk.Button(row, text=f"Open {PAGE_TITLES.get(issue.page, 'Connection')} settings",
                              style="BannerLink.TButton", command=lambda page=issue.page: open_settings(page))
            link.pack(side="right", anchor="n", padx=(12, 0))
            self.issue_labels.append(label)
            self.links.append(link)
        if count > SHOWN:
            ttk.Label(self, text=f"{count - SHOWN} more in the Log.", style="Banner.TLabel",
                      padding=(22, 2, 0, 0)).pack(anchor="w")
