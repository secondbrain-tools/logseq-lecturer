"""Desktop service checks, per-Lecture activation and authenticated live controls."""
from copy import deepcopy
from queue import Empty, Queue
import shlex
import threading
import tkinter as tk
from tkinter import ttk, messagebox, filedialog
import webbrowser

from app.application.presentation_services import Opening, validate_profile
from app.presentation import service_catalog as services
from app.presentation.opening import publication_identity


def publish_services(app):
    app.sync_ui_to_state()
    keys = app.app_state.selected_presentations
    if app.publish_type.get() != 'presentation' or len(keys) != 1:
        messagebox.showinfo('Presentation services','Select one Lecture first.',parent=app)
        return
    output = app.export_dir.get()
    ServiceWindow(app, app.yaml_config, publication_identity(keys[0]), output,
                  live=app.live_server_ui.live_server)


class ServiceWindow(tk.Toplevel):
    def __init__(self,parent,settings,identity=None,output=None,*,live=None,save=None,root=None):
        super().__init__(parent)
        self.title('Presentation services' + (' · '+identity.publication_uuid[:8] if identity else ''))
        self.transient(parent.winfo_toplevel())
        self.settings, self.identity, self.output, self.live = settings, identity, output, live
        self.root_path = root or (settings.get_artifact_root(output) if identity else None)
        self.save = save
        self.frontend = deepcopy(settings.config.get('presentation-frontend',{}))
        self.profiles = self.frontend.setdefault('service-profiles',{})
        self.permission = list(settings.get_artifact_enabled_runtimes())
        self.cancel = threading.Event()
        self.busy = False
        self.update_trial = None
        self.protocol('WM_DELETE_WINDOW',self.close)
        self.body = ttk.Frame(self,padding=16)
        self.body.pack(fill='both',expand=True)
        self.note = tk.StringVar(value='Reading services…')
        ttk.Label(self.body,textvariable=self.note,wraplength=730,justify='left').pack(anchor='w',pady=(0,10))
        self.table = ttk.Treeview(self.body,columns=('name','mode','allowed','result'),show='headings',
                                  height=5,selectmode='browse')
        for col,label,width in [('name','Service',145),('mode','Execution',98),('allowed','Access', 90),
                                ('result','Last check',380)]:
            self.table.heading(col,text=label,anchor='w')
            self.table.column(col,width=width,anchor='w')
        self.table.pack(fill='x')
        self.table.bind('<<TreeviewSelect>>',self.show)
        self.details=ttk.Frame(self.body)
        self.details.pack(fill='both',expand=True,pady=8)
        self.actions=ttk.Frame(self.body)
        self.actions.pack(fill='x')
        self.add_button(self.actions,'Check all',self.check)
        self.add_button(self.actions,'Refresh',self.reload)
        ttk.Button(self.actions,text='Close',command=self.close).pack(side='right')
        self.cancel_button=ttk.Button(self.actions,text='Cancel test',command=self.cancel.set,state='disabled')
        self.cancel_button.pack(side='right',padx=6)
        self.reload()

    @staticmethod
    def add_button(parent,text,callback):
        button=ttk.Button(parent,text=text,command=callback)
        button.pack(side='left',padx=(0,6))
        return button

    def close(self):
        self.cancel.set()
        if self.busy:
            self.note.set('Waiting for the operation and cleanup to finish…')
            self.after(180,self.close)
        else:
            self.destroy()

    def work(self,description,operation,done,cancellable=False,*,test_key=None):
        if self.busy:
            return
        self.note.set(description)
        self.cancel.clear()
        self.busy=True
        if self.update_trial:
            self.update_trial()
        if test_key:
            self.table.set(test_key,'result','Checking prerequisites…')
        if cancellable:
            self.cancel_button.configure(state='normal')
        results=Queue()
        def run():
            try:
                results.put((True,operation()))
            except Exception as error:
                results.put((False,str(error)))
        def poll():
            try:
                success,value=results.get_nowait()
            except Empty:
                self.after(80,poll)
                return
            self.busy=False
            self.cancel_button.configure(state='disabled')
            if test_key:
                self.table.set(test_key,'result',value)
            try:
                if success:
                    done(value)
                else:
                    self.note.set(value)
            except (OSError,ValueError) as error:
                self.note.set(str(error))
            finally:
                if self.update_trial:
                    self.update_trial()
        threading.Thread(target=run,daemon=True).start()
        self.after(80,poll)

    def reload(self, *, completed=None):
        config=deepcopy(self.settings.config)
        def read():
            catalog = services.catalog(config)
            rows = {}
            instances = {}
            label = 'Choose a service to review its launch settings.'
            if self.identity:
                captured=services.captured_services(self.root_path,self.output,self.identity)
                label='Generate the Lecture to check its selected services.' if captured is None else (
                    'Services in the completed presentation' if captured else 'This presentation uses no services.')
                if captured is not None:
                    for r in captured:
                        local=catalog.get(r['id'])
                        if local:
                            rows[r['id']]=dict(local,captured=r,changed=r.get('manifest',local['manifest'])!=local['manifest'])
                        else:
                            rows[r['id']]=dict(r,name=r['id'],changed=True,directory=None)
                    for title,request in services.controllers(self.live,self.root_path,self.output,self.identity):
                        result=request({})
                        if result.get('failure'):
                            label+=' · '+title+' failed: '+result['failure']
                        for sid,status in result['sessions'].items():
                            instances[title+' · '+sid[:8]]=(request,sid,status)
            else:
                rows=catalog
            return rows,instances,label
        def display(data):
            self.rows,self.instances,label=data
            self.update_trial=None
            self.note.set(f'{completed} · {label}' if completed else label)
            previous=self.table.selection()
            self.table.delete(*self.table.get_children())
            for key,r in self.rows.items():
                profile=self.profiles.get(key,{})
                self.table.insert('','end',iid=key,values=(r['name'],profile.get('provider','local').title(),
                    'Enabled' if key in self.permission else 'Disabled','Not checked'))
            for child in self.details.winfo_children():
                child.destroy()
            if self.rows:
                self.table.selection_set(previous[0] if previous and previous[0] in self.rows else next(iter(self.rows)))
        self.work('Reading the runtime catalog…',read,display)

    def selection(self):
        if self.identity:
            return self.frontend.get('service-selection',{}).get(self.identity.key)
        return None

    def check(self,key=None):
        if not getattr(self,'rows',None):
            return
        profiles=deepcopy(self.profiles)
        def done(results):
            self.note.set('Checks cancelled.' if self.cancel.is_set() else 'Checks complete. Use Test start to confirm readiness.')
            for k,value in results.items():
                if not key or key==k:
                    self.table.set(k,'result',value)
            if key:
                self.note.set(results[key])
        self.work('Checking prerequisites…',lambda:services.check(list(self.rows.values()),
                  self.permission,profiles,self.selection(),key,self.cancel),done,True)

    def show(self,event=None):
        if not self.table.selection():
            return
        self.update_trial=None
        key=self.table.selection()[0]
        r=self.rows[key]
        for child in self.details.winfo_children():
            child.destroy()
        if r.get('changed'):
            ttk.Label(self.details,text='The captured definition differs from the catalog. Review and generate again.').pack()
            return
        row=ttk.Frame(self.details)
        row.pack(fill='x')
        profile=self.profiles.get(key,{})
        allowed=tk.BooleanVar(value=key in self.permission)
        mode=tk.StringVar(value=profile.get('provider','local').title())
        ttk.Checkbutton(row,text='Enable on this computer',variable=allowed).pack(side='left')
        selected=tk.BooleanVar(value=self.selection() is None or key in self.selection())
        if self.identity:
            ttk.Checkbutton(row,text='Use for this Lecture',variable=selected).pack(side='left',padx=10)
        selector=ttk.Combobox(row,textvariable=mode,state='readonly',values=('Local','Docker','External'),width=14)
        selector.pack(side='right')
        ttk.Label(row,text='Execution  ').pack(side='right')
        form=ttk.Frame(self.details)
        form.pack(fill='x',pady=8)
        form.columnconfigure(1,weight=1)
        fields={}
        def field(name,label,value,browse=False):
            index=len(fields)
            ttk.Label(form,text=label).grid(row=index,column=0,sticky='w',padx=(0,16),pady=2)
            variable=fields[name]=tk.StringVar(value=value)
            ttk.Entry(form,textvariable=variable).grid(row=index,column=1,sticky='ew')
            if browse:
                def choose():
                    path=filedialog.askopenfilename(parent=self)
                    if path:variable.set(path)
                ttk.Button(form,text='Browse…',command=choose).grid(row=index,column=2,padx=4)
        buttons=ttk.Frame(self.details)
        buttons.pack(fill='x',pady=4)
        reason=ttk.Label(self.details,wraplength=680,justify='left')
        reason.pack(anchor='w')
        def render(_=None):
            for widget in (*form.winfo_children(),*buttons.winfo_children()):
                widget.destroy()
            fields.clear()
            provider=mode.get().lower()
            options=profile.get(provider,{})
            if provider=='local':
                field('executable','Program or script',options.get('executable') or next(iter(r['start']),''),True)
                field('args','Arguments',shlex.join(options.get('args',r['start'][1:])))
                field('version-args','Version arguments',shlex.join(options.get('version-args',r.get('service',{}).get('version-args',[]))))
                # A replacement launcher cannot inherit a version probe from a different program.
                probe=fields['version-args']
                fields['executable'].trace_add('write',lambda *_:probe.set(''))
            elif provider=='docker':
                editor=key=='code-server'
                field('image','Image',options.get('image','codercom/code-server:4.109.2' if editor else ''))
                field('container-port','Container port',options.get('container-port',8080))
                field('project-target','Project mount',options.get('project-target','/workspace'))
                default=['--bind-addr','{host}:{port}','--auth','none','{project_dir}'] if editor else []
                field('args','Image arguments',shlex.join(options.get('args',default)))
            else:
                field('url','Existing HTTP(S) URL',options.get('url',''))
            if provider!='external':
                field('port','Host port (0 = automatic)',profile.get('port',0))
            field('health-path','Health path',profile.get('health-path') or r.get('healthUrl') or '/')
            field('timeout','Timeout in seconds',profile.get('timeout',10))
            self.add_button(buttons,'Review and save',lambda:apply(False))
            if provider=='docker':
                self.add_button(buttons,'Download image…',lambda:apply(True))
            self.add_button(buttons,'Check saved',lambda:self.check(key))
            test_button=self.add_button(buttons,'Test connection' if provider=='external' else 'Test start…',test)
            initial={name:value.get() for name,value in fields.items()}
            def update(*_):
                message=''
                if (provider!=profile.get('provider','local') or
                        allowed.get()!=(key in self.permission) or
                        selected.get()!=(self.selection() is None or key in self.selection()) or
                        any(value.get()!=initial[name] for name,value in fields.items())):
                    message='Choose Review and save to test your changes.'
                else:
                    try:
                        Opening(tuple(self.permission),self.profiles,self.selection()).trial_services(
                            list(self.rows.values()),key)
                    except ValueError as error:
                        message=str(error)
                reason.configure(text=message)
                test_button.configure(state='disabled' if self.busy or message else 'normal')
            self.update_trial=update
            traces=[(value,value.trace_add('write',update)) for value in fields.values()]
            def detach(_):
                for value,token in traces:
                    value.trace_remove('write',token)
                self.update_trial=None
            test_button.bind('<Destroy>',detach)
            update()
            ttk.Label(form,text='Runtime ID: '+key+'   ·   '+str(r['directory']),wraplength=680,
                      style='Hint.TLabel').grid(row=len(fields),column=0,columnspan=3,sticky='w',pady=(4,0))
        def apply(download):
            if self.busy:return
            provider=mode.get().lower()
            try:
                values={k:v.get().strip() for k,v in fields.items()}
                new=dict(provider=provider,timeout=int(values.pop('timeout')),port=int(values.pop('port',0)))
                new['health-path']=values.pop('health-path')
                for k in ('args','version-args'):
                    if k in values:values[k]=shlex.split(values[k])
                if 'container-port' in values:values['container-port']=int(values['container-port'])
                new[provider]=values
                validate_profile(new)
                if provider=='local' and not values['executable']:
                    raise ValueError('Enter an executable or script')
            except ValueError as error:
                self.note.set(str(error))
                return
            active,chosen=allowed.get(),selected.get()
            description='Download this image and save' if download else 'Save this profile'
            warning='Only approve software and projects you trust. Local commands use your account. The editor can run commands.'
            if not messagebox.askokcancel('Review service',description+' for '+key+'?\n\n'+
                    '\n'.join(str(v) for v in values.values())+'\n\n'+warning,parent=self):
                return
            def commit(result):
                self.profiles[key]=result
                if active and key not in self.permission:self.permission.append(key)
                if not active and key in self.permission:self.permission.remove(key)
                if self.identity:
                    ids=set(self.rows if self.selection() is None else self.selection())
                    if chosen:ids.add(key)
                    else:ids.discard(key)
                    self.frontend.setdefault('service-selection',{})[self.identity.key]=sorted(ids)
                self.frontend['artifact-enabled-runtimes']=self.permission
                if self.save:
                    self.save(self.frontend)
                else:
                    current=self.settings.config.setdefault('presentation-frontend',{})
                    current.setdefault('service-profiles',{})[key]=result
                    current.setdefault('service-selection',{})[self.identity.key]=sorted(ids)
                    permitted=set(current.get('artifact-enabled-runtimes',()))
                    if active:permitted.add(key)
                    else:permitted.discard(key)
                    current['artifact-enabled-runtimes']=sorted(permitted)
                    self.settings.save_config()
                self.table.item(key,values=(r['name'],provider.title(),'Enabled' if active else 'Disabled','Not checked'))
                self.note.set('Profile reviewed. Save Settings to keep it.' if self.save else 'Saved. Reopen the presentation to apply changes.')
                if self.table.selection()==(key,):self.show()
            self.work('Preparing image…' if download else 'Checking launch definition…',
                      lambda:services.reviewed(r,new,download=download),commit)
        def test():
            if self.busy:return
            rows=list(self.rows.values())
            opening=Opening(tuple(self.permission),deepcopy(self.profiles),self.selection())
            chain=opening.trial_services(rows,key)
            names=', '.join(r['id'] for r in chain)
            if messagebox.askokcancel('Test saved service','Check prerequisites and test '+names+
                    ' in a temporary session? This may run local software or contact an external service. '
                    'Lecturer stops the services it starts after the test.',parent=self):
                self.work('Checking prerequisites and testing '+key+'…',
                          lambda:services.trial(rows,key,opening.profiles,self.cancel,
                                                permission=opening.permissions,selection=opening.selection),
                          self.note.set,True,test_key=key)
        allowed.trace_add('write',lambda *_:self.update_trial())
        selected.trace_add('write',lambda *_:self.update_trial())
        selector.bind('<<ComboboxSelected>>',render)
        render()
        for title,(request,sid,data) in self.instances.items():
            if key in data['services']:
                self.controls(key,title,request,sid,data)

    def controls(self,key,title,request,sid,data):
        state=data['services'][key]
        box=ttk.LabelFrame(self.details,text=title+'  ·  '+state['provider'].title()+'  ·  '+state['state']+'  '+(state['url'] or ''),padding=5)
        box.pack(fill='x',pady=4)
        def action(name,confirmed=False):
            body=dict(key=key,session=sid,delivery=data['delivery'],action=name,confirmed=confirmed)
            def done(result):
                if 'confirm' in result:
                    if messagebox.askokcancel('Affected services',name.title()+' these services?\n'+
                            ', '.join(result['confirm']),parent=self):action(name,True)
                else:self.reload()
            self.work('Updating the service…',lambda:services.control(request,body),done)
        if key=='code-server' and data.get('projectErrors'):
            ttk.Label(box,text=' · '.join(data['projectErrors']),wraplength=430).pack(anchor='w')
        if key=='code-server' and data.get('steps'):
            self.step_controls(box,request,sid,data)
        external=state['provider']=='external'
        if state['state']=='Stopped':
            self.add_button(box,'Connect' if external else 'Start',lambda:action('start'))
        else:
            if state['url']:
                self.add_button(box,'Open',lambda:webbrowser.open(state['url']))
            self.add_button(box,'Disconnect' if external else 'Stop',lambda:action('stop'))
            if external:
                self.add_button(box,'Check connection',lambda:action('status'))
            else:
                self.add_button(box,'Restart',lambda:action('restart'))
                self.add_button(box,'Logs',lambda:messagebox.showinfo('Service log',state['log'] or 'No output',parent=self))

    def step_controls(self,box,request,sid,data):
        row=ttk.Frame(box)
        row.pack(fill='x')
        steps=data['steps']
        chosen=ttk.Combobox(row,state='readonly',values=[s['label'] for s in steps],width=42)
        chosen.pack(side='left',fill='x',expand=True)
        chosen.current(0)
        def run():
            page=steps[chosen.current()]
            target=dict(session=sid,delivery=data['delivery'])
            def done(result):
                if result.get('done'):
                    self.note.set(result['message'])
                    return
                prompt=f"{page['label']}\nSession {sid[:8]} · {result['count']} entries"
                if result['action']=='replace':
                    prompt+='\nSwitch to a fresh copy? Save any live work elsewhere first. Unsaved changes can be lost.'
                elif result['total']:
                    prompt+=f"\nSkip all {result['total']} conflicts and add the remaining files?\n"+'\n'.join(result['conflicts'])
                else:
                    prompt+='\nAdd the new files to the current project?'
                if messagebox.askokcancel('Apply project step',prompt,parent=self):
                    body=dict(**target,action='apply-step',review=result['review'],confirmed=True,omit=bool(result['total']))
                    self.work('Applying step…',lambda:services.control(request,body),
                              lambda data:self.reload(completed=data['message']))
            body=dict(**target,action='review-step',occurrence=page['occurrence'])
            self.work('Reviewing step…',lambda:services.control(request,body),done)
        self.add_button(row,'Apply project step…',run)
