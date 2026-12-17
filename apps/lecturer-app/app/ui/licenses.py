"""Offline third-party notices for the installed distribution."""
import json
import tkinter as tk
import webbrowser
from importlib.resources import files
from tkinter import messagebox, ttk
from tkinter.scrolledtext import ScrolledText
from urllib.parse import urlsplit


def load_notices(directory=None):
    directory = directory or files('app').joinpath('licenses')
    result = []
    for name in ('notices.json', 'runtime.json'):
        path = directory.joinpath(name)
        if name == 'runtime.json' and not path.is_file():
            continue
        rows = json.loads(path.read_text(encoding='utf-8'))
        if not isinstance(rows, list) or not rows:
            raise ValueError(f'Empty license data in {name}')
        for row in rows:
            if not isinstance(row, dict) or not all(isinstance(row.get(k), str) and row[k].strip()
                    for k in ('name', 'license', 'url', 'version', 'text', 'changes', 'obligations')):
                raise ValueError(f'Incomplete license data in {name}')
            url = urlsplit(row['url'])
            if url.scheme != 'https' or not url.hostname or url.username:
                raise ValueError(f'Invalid project link in {name}')
            result.append(row)
    return sorted(result, key=lambda row: row['name'].casefold())


def show_licenses(parent):
    try:
        rows = load_notices()
    except (OSError, ValueError) as error:
        messagebox.showerror('Third-party licenses',
            f'Could not read the installed notices. Reinstall this version or open '
            f'THIRD-PARTY-NOTICES.html from its release.\n\n{error}', parent=parent)
        return None
    return LicenseWindow(parent, rows)


class LicenseWindow(tk.Toplevel):
    def __init__(self, parent, rows, opener=webbrowser.open):
        super().__init__(parent)
        self.title('Third-party licenses')
        self.transient(parent)
        self.bind('<Escape>', lambda _: self.destroy())
        self.rows = rows
        self.opener = opener
        self.columnconfigure(0, weight=1)
        self.rowconfigure(2, weight=1)
        self.geometry(f'{min(920, self.winfo_screenwidth()*9//10)}x{min(630, self.winfo_screenheight()*9//10)}')
        ttk.Label(self, text='Search by component or license').grid(sticky='w', padx=16, pady=(14,4))
        self.query = tk.StringVar(self)
        search = ttk.Entry(self, textvariable=self.query)
        search.grid(row=1, column=0, sticky='ew', padx=16)
        panes = ttk.Panedwindow(self, orient='horizontal')
        panes.grid(row=2, column=0, sticky='nsew', padx=16, pady=12)
        left = ttk.Frame(panes)
        self.listbox = tk.Listbox(left, exportselection=False, width=28)
        scroll = ttk.Scrollbar(left, command=self.listbox.yview)
        self.listbox.configure(yscrollcommand=scroll.set)
        scroll.pack(side='right', fill='y')
        self.listbox.pack(fill='both', expand=True)
        panes.add(left, weight=1)
        right = ttk.Frame(panes)
        self.detail = ScrolledText(right, wrap='word', width=52, font='TkDefaultFont', padx=12, pady=8)
        self.detail.pack(fill='both', expand=True)
        panes.add(right, weight=3)
        actions = ttk.Frame(self)
        actions.grid(row=3, column=0, sticky='ew', padx=16, pady=(0,12))
        self.link = ttk.Button(actions, text='Open project in browser', command=self.open_project)
        self.link.pack(side='left')
        ttk.Button(actions, text='Close', command=self.destroy).pack(side='right')
        self.query.trace_add('write', self.filter_rows)
        self.listbox.bind('<<ListboxSelect>>', self.select)
        search.bind('<Down>', lambda _: self.listbox.focus_set())
        self.filter_rows()
        search.focus_set()

    def filter_rows(self, *_):
        needle = self.query.get().strip().casefold()
        self.matches = [r for r in self.rows if needle in (r['name']+' '+r['license']).casefold()]
        self.listbox.delete(0, 'end')
        if self.matches:
            self.listbox.insert('end', *(r['name'] for r in self.matches))
            self.listbox.selection_set(0)
        self.select()

    def select(self, *_):
        selection = self.listbox.curselection()
        self.selected = self.matches[selection[0]] if selection else None
        self.link.configure(state='normal' if self.selected else 'disabled')
        text = 'No matching components.'
        if self.selected:
            r = self.selected
            text = (f"{r['name']}  ·  {r['version']}\n{r['license']}\n{r['url']}\n\n"
                    f"{r['changes']}\n{r['obligations']}\n\n{r['text']}")
        self.detail.configure(state='normal')
        self.detail.delete('1.0','end')
        self.detail.insert('1.0', text)
        self.detail.configure(state='disabled')
        self.detail.yview_moveto(0)

    def open_project(self):
        if self.selected and not self.opener(self.selected['url']):
            messagebox.showerror('Third-party licenses', 'Could not open the browser. Copy the project URL from the notice.', parent=self)
