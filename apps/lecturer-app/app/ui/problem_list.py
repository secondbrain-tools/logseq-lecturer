"""Desktop problem list: Lecturer diagnostics as actionable, located entries.

A driving adapter. Text comes from app.authoring.diagnostic_text; environment
effects (opening a URL, writing the clipboard) are injected by composition.
"""
import tkinter as tk
from collections.abc import Callable
from tkinter import ttk
from urllib.parse import quote

from app.authoring.diagnostic_text import describe,location_text,summary_line,support_text
from app.ui import theme

SEVERITY_ORDER={'error':0,'warning':1,'info':2}
SEVERITY_LABEL={'error':'Error','warning':'Warning','info':'Info'}
NOT_RUN='No run yet. Problems from the latest Generate or Preview appear here.'


def block_reference(uuid:str)->str:
    return '(('+uuid+'))'


def logseq_block_link(graph_name:str|None,uuid:str)->str|None:
    """Logseq deep link to a block; None when the graph name is unknown."""
    if not graph_name or not uuid:return None
    return 'logseq://graph/'+quote(graph_name,safe='')+'?block-id='+quote(uuid,safe='-')


def ordered_problems(groups):
    """Sort entries per (publication, output) group: errors first, then outline order.

    ``groups`` maps a publication label to its diagnostics. Info entries other
    than truncation notices are omitted from the list.
    """
    result=[]
    for publication,diagnostics in groups.items():
        visible=[d for d in diagnostics if d.severity in ('error','warning') or d.code=='DIAGNOSTICS_TRUNCATED']
        by_target={}
        for index,d in enumerate(visible):by_target.setdefault(d.target or '',[]).append((index,d))
        for target,items in by_target.items():
            items.sort(key=lambda pair:(SEVERITY_ORDER.get(pair[1].severity,3),pair[0]))
            result.append((publication,target,[d for _,d in items]))
    return result


class ProblemList(ttk.Frame):
    def __init__(self,parent,*,open_url:Callable[[str],object],set_clipboard:Callable[[str],None],
                 version:str,graph_name:Callable[[],str|None]=lambda:None,
                 show_publish:Callable[[],object]|None=None):
        super().__init__(parent)
        self.open_url=open_url;self.set_clipboard=set_clipboard;self.version=version;self.graph_name=graph_name
        self.entries={};self.all=[]
        self.summary=tk.StringVar(value=NOT_RUN)
        ttk.Label(self,textvariable=self.summary,wraplength=720,justify='left').pack(fill='x',padx=8,pady=(8,4))
        self.tree=ttk.Treeview(self,columns=('severity','location'),show='tree headings',height=8,selectmode='browse')
        # Headings read from the left, as in the Artifacts table (critique 2, N34).
        self.tree.heading('#0',text='Problem',anchor='w')
        self.tree.heading('severity',text='Severity',anchor='w')
        self.tree.heading('location',text='Location',anchor='w')
        self.tree.column('#0',width=300);self.tree.column('severity',width=80,stretch=False);self.tree.column('location',width=360)
        self.tree.pack(fill='both',expand=True,padx=8)
        self.tree.bind('<<TreeviewSelect>>',lambda _event:self._show_selected())
        detail_area=ttk.Frame(self)
        detail_area.pack(fill='x',padx=8,pady=4)
        self.detail=tk.Text(detail_area,height=8,wrap='word',state='disabled')
        # The details of a long problem scroll (critique 2, N36).
        self.detail_scrollbar=ttk.Scrollbar(detail_area,orient='vertical',command=self.detail.yview)
        self.detail.configure(yscrollcommand=self.detail_scrollbar.set)
        self.detail_scrollbar.pack(side='right',fill='y')
        self.detail.pack(side='left',fill='x',expand=True)
        buttons=ttk.Frame(self);buttons.pack(fill='x',padx=8,pady=(0,8))
        self.open_button=ttk.Button(buttons,text='Open in Logseq',command=self.open_selected,state='disabled')
        self.copy_button=ttk.Button(buttons,text='Copy location',command=self.copy_location,state='disabled')
        self.support_button=ttk.Button(buttons,text='Copy for support',command=self.copy_support,state='disabled')
        self.details_shown=tk.BooleanVar(value=False)
        self.details_toggle=ttk.Checkbutton(buttons,text='Technical details',variable=self.details_shown,command=self._show_selected)
        for widget in (self.open_button,self.copy_button,self.support_button):widget.pack(side='left',padx=(0,6))
        self.details_toggle.pack(side='right')
        self.notice=tk.StringVar(value='')
        ttk.Label(self,textvariable=self.notice,wraplength=720,justify='left').pack(fill='x',padx=8,pady=(0,8))
        # Before the first run: one message and a way to Publish instead of empty widgets (critique 2, N35).
        self.empty_frame=ttk.Frame(self,padding=16)
        ttk.Label(self.empty_frame,text=NOT_RUN,wraplength=420,justify='center').pack(pady=(0,8))
        self.empty_button=ttk.Button(self.empty_frame,text='Go to Publish',
                                     command=show_publish or (lambda:None))
        if show_publish is not None:
            self.empty_button.pack()
        self.empty_frame.place(relx=0,rely=0,relwidth=1,relheight=1)

    def show(self,groups,*,finished_at=None,failed=False):
        """Replace the list. ``groups`` maps a publication label to its diagnostics;
        ``finished_at`` names the run's time in the text shown when it has no problems (F43).
        ``failed`` marks a run that failed before it reported problems (critique 2, N9)."""
        self.empty_frame.place_forget()
        self.tree.delete(*self.tree.get_children());self.entries.clear();self.all=[];self.notice.set('')
        marks=theme.images(self)
        sentences=[]
        for publication,target,diagnostics in ordered_problems(groups):
            self.all.extend(diagnostics)
            label=describe(diagnostics[0]).target_label if diagnostics else target
            parent=self.tree.insert('','end',text=publication+(' — '+label if label else ''),open=True)
            for diagnostic in diagnostics:
                view=describe(diagnostic)
                mark=marks.get('severity-'+view.severity,'')
                item=self.tree.insert(parent,'end',text=view.summary,image=mark,
                                      values=(SEVERITY_LABEL.get(view.severity,view.severity),view.location_text))
                self.entries[item]=(diagnostic,view)
            line=summary_line(diagnostics)
            if line:sentences.append((publication+': ' if len(groups)>1 else '')+line)
        clean='The latest run'+(' at '+finished_at if finished_at else '')+' reported no problems.'
        if failed and not sentences:
            clean='The run'+(' at '+finished_at if finished_at else '')+' failed before problems were reported. See the Log.'
        self.summary.set(' '.join(sentences) or clean)
        self.support_button.configure(state='normal' if self.all else 'disabled')
        first=next(iter(self.entries),None)
        if first:self.tree.selection_set(first);self.tree.see(first)
        self._show_selected()

    def selected(self):
        selection=self.tree.selection()
        return self.entries.get(selection[0]) if selection else None

    def _show_selected(self):
        entry=self.selected()
        self.open_button.configure(state='normal' if entry and entry[0].node_uuid else 'disabled')
        self.copy_button.configure(state='normal' if entry else 'disabled')
        text=''
        if entry:
            diagnostic,view=entry
            lines=[view.summary+(' — '+view.target_label if view.target_label else '')]
            if view.location_text:lines.append('Where: '+view.location_text)
            lines.append('Why: '+view.explanation)
            lines.append('What to do: '+view.action)
            if view.outcome:lines.append(view.outcome)
            if self.details_shown.get():lines.append('Technical details: '+', '.join(k+'='+str(v) for k,v in view.technical.items()))
            text='\n'.join(lines)
        self.detail.configure(state='normal');self.detail.delete('1.0','end');self.detail.insert('1.0',text);self.detail.configure(state='disabled')

    def open_selected(self):
        entry=self.selected()
        if not entry or not entry[0].node_uuid:return
        uuid=entry[0].node_uuid
        # Always copy the reference: the deep link may not navigate in every Logseq version.
        self.set_clipboard(block_reference(uuid))
        link=logseq_block_link(self.graph_name(),uuid);opened=False
        if link:
            try:opened=bool(self.open_url(link))
            except Exception:opened=False
        self.notice.set(('Asked Logseq to show the block. ' if opened else '')+
            'The block reference was copied. If Logseq does not show the block, paste the reference into Logseq search.')

    def copy_location(self):
        entry=self.selected()
        if entry:self.set_clipboard(location_text(entry[1]));self.notice.set('Location copied.')

    def copy_support(self):
        if self.all:
            self.set_clipboard(support_text(self.all,self.version))
            self.notice.set('Support details copied. They contain codes and identifiers only, no titles or text.')
