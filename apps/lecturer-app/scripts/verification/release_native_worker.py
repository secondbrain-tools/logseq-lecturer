"""IPC acceptance driver using only public export/watch/preview production paths."""
from pathlib import Path
from dataclasses import asdict
from copy import deepcopy
from uuid import uuid4
import json,sys,time,threading,os,ast,signal,traceback
ROOT=Path(__file__).resolve().parents[2]
INSTALLED=os.environ.get('LECTURER_ACCEPTANCE_INSTALLED')=='1'
if not INSTALLED:sys.path.insert(0,str(ROOT))
from app.config import YamlConfig,default_config
from app.contracts import load_contracts
from app.state import AppState
from app.ui.ui_calls import UiCalls
from app.logseq.native import PublicationIdentity,plain
from app.artifacts.publisher import sha
from app.artifacts.retention import ArtifactRetention
from app.presentation.native_preview import NativePreviewService
from app.presentation.sessions import RuntimeSessionService
from app.watcher.auto_generator import AutoGenerator
from app.template_architecture.builtin import builtin_directory
tree=ast.parse((ROOT/'tests/native/test_runtime_sessions.py').read_text())
fixture_bytes={n.targets[0].id:n.value.value for n in tree.body if isinstance(n,ast.Assign) and isinstance(n.targets[0],ast.Name) and isinstance(n.value,ast.Constant) and isinstance(n.value.value,bytes)}
SERVER,TOOL=fixture_bytes['SERVER'],fixture_bytes['TOOL']


def main():
    config=json.loads(sys.stdin.readline());out=ROOT/'output/migration-proofs/m1009-native';out.mkdir(parents=True,exist_ok=True);artifacts=out/'artifacts';fixture=out/'fixture-artifacts';runtime=fixture/'runtimes/fixture';runtime.mkdir(parents=True,exist_ok=True);plugin=fixture/'plugins/fixture-style';plugin.mkdir(parents=True,exist_ok=True)
    (out/'worker-traces.log').write_text('Python thread snapshots, sampled under the interpreter lock.\n')
    (runtime/'server.py').write_bytes(SERVER);(runtime/'tool.py').write_bytes(TOOL)
    (runtime/'manifest.yaml').write_text('id: fixture\ntype: runtime\nscope: presentation\noutputs: [presentation]\noutput-root: runtimes/fixture\nstart: ['+json.dumps(sys.executable)+', "{runtime_dir}/server.py", "{port}"]\nhealth-url: /health\ntools:\n  write:\n    binary: '+json.dumps(sys.executable)+'\n    args: ["{runtime_dir}/tool.py", "{presentation_dir}", "{env.ACCESS_TOKEN}"]\n    timeout: 3\n    auto-trigger: manual\n')
    (plugin/'manifest.yaml').write_text('id: fixture-style\ntype: plugin\noutputs: [presentation]\noutput-root: plugin/fixture-style\ninject:\n  html-head: [style.css]\n')
    (plugin/'style.css').write_text('.pub-slide{border-top:7px solid rgb(190,20,30)}')
    app=fixture/'apps/fixture-app';app.mkdir(parents=True,exist_ok=True)
    (app/'manifest.yaml').write_text('id: fixture-app\ntype: app\noutputs: [presentation]\noutput-root: apps/fixture-app\ninject:\n  html-body-end: [client.js]\n')
    (app/'client.js').write_text("const widget=document.createElement('div');widget.id='fixture-app-widget';widget.textContent='NATIVE APP CLIENT';document.body.append(widget);")
    yaml=YamlConfig.__new__(YamlConfig);yaml.config=deepcopy(default_config);yaml.config.update({'logseq':config['api'],'output-dir':str(out),'artifact-root':str(artifacts),'watcher':{'poll-interval-ms':300,'debounce-delay-ms':200},'env':{'ACCESS_TOKEN':'release-private-test-token'},'presentation-frontend':{'domains':{'fixture':{'runtime':'fixture'}}}});yaml.config['export']['keep-generations']=True;yaml.config['templates']['root-directories']=[str(builtin_directory() if INSTALLED else ROOT.parent.parent/'template-modules'),str(fixture)];yaml.config_file=str(out/'unused-config.yaml')
    identity=PublicationIdentity(config['graphUuid'],config['publicationUuid']);state=AppState(selected_type='Publication Group',selected_groups=[config['graphUuid']+'/'+config['groupUuid']],export_directory=str(out));ui=UiCalls(yaml,state);ui.gateway.connect(expected_graph_uuid=identity.graph_uuid);ui.refresh_selection();messages=[]
    def progress(percent,message):messages.append(message)
    results=ui.generate(progress);publisher=ui.artifact_store.publisher
    sessions=RuntimeSessionService(out/'.lecturer-sessions',publisher,environment=yaml.config['env'],domains={'fixture':{'runtime':'fixture'}},start_timeout=3)
    service=NativePreviewService(publisher,sessions=sessions,state_root=out/'.lecturer-preview').start();watcher=AutoGenerator(ui,yaml);all_hashes={};errors=[]
    progress_stop=threading.Event()
    def heartbeat():
        samples=0
        while not progress_stop.wait(1):
            value={'requests':ui.gateway.request_count,'maxRssKiB':__import__('resource').getrusage(__import__('resource').RUSAGE_SELF).ru_maxrss,'watchError':watcher.last_error,'watchResults':len(watcher.results),'generating':watcher.generation_in_progress,'revision':watcher.revision,'tracked':len(watcher.page_monitor.tracked_pages),'cancelled':watcher.cancel.is_set()}
            (out/'worker-progress.json').write_text(json.dumps(value))
            samples+=1
            if samples%30==0:
                with (out/'worker-traces.log').open('a') as trace:
                    for thread_id,frame in sys._current_frames().items():trace.write('\nThread '+str(thread_id)+'\n'+''.join(traceback.format_stack(frame)))
    threading.Thread(target=heartbeat,daemon=True).start()
    def status():
        entries=[]
        for key in ui.selected_keys():
            id=PublicationIdentity(*key.split('/'));g=publisher.current(id,verify_files=False)
            entries.append({'identity':key,'generationId':g.manifest['generationId'],'revision':g.pointer['revision'],'manifestSha256':g.pointer['manifestSha256'],'targets':plain(g.manifest['targets']),'displayTitle':g.manifest['displayTitle']})
        try:epoch=ui.gateway.session.epoch
        except Exception:epoch=None
        return {'entries':entries,'generating':watcher.generation_in_progress,'watchError':watcher.last_error,'watchResults':len(watcher.results),'epoch':epoch,'sessions':[{'id':s.id,'generationId':s.generation_id,'state':s.state,'ports':{k:v.port for k,v in s.launches.items()}} for s in sessions.sessions.values()]}
    def answer(value):print(json.dumps(value),flush=True)
    answer({'implementation':__import__('app.native_processor',fromlist=['__file__']).__file__,'installed':INSTALLED,'status':'ready','url':service.open_publication(identity,enabled_runtimes=('fixture',)),'server':service.url,'fixture':str(fixture),'publicationIdentity':identity.key,'initial':status()})
    def interrupted(*_):raise SystemExit(143)
    signal.signal(signal.SIGTERM,interrupted)
    try:
        for line in sys.stdin:
            command=json.loads(line);op=command['op']
            try:
                if op=='status':
                    try:answer(status())
                    except Exception as error:
                        current=publisher.current(identity,verify_files=False);answer({'watchError':watcher.last_error or str(error),'generating':watcher.generation_in_progress,'currentGeneration':current.manifest['generationId'],'entries':[]})
                elif op=='export':
                    target=PublicationIdentity(config['graphUuid'],command.get('publicationUuid',config['publicationUuid']));processor=ui.processor();result=processor.export(target,requested=command.get('requested',('presentation','document')));answer({'status':'committed','generationId':result.generation.manifest['generationId'],'targets':plain(result.generation.manifest['targets']),'diagnostics':result.report.to_dict()})
                elif op=='watch':
                    state.selected_type='Presentation';state.selected_presentations=[identity.key];state.selected_groups=[];watcher.enable();answer({'status':'watching'})
                elif op=='stop-watch':watcher.disable();answer({'status':'stopped'})
                elif op=='reconnect':
                    watcher.disable();ui.gateway.connect(expected_graph_uuid=config['graphUuid']);ui.selection=None;ui.refresh_selection();answer({'epoch':ui.gateway.session.epoch})
                elif op=='tool':
                    s=next(s for s in sessions.sessions.values() if s.id==command['sessionId']);before={p.relative_to(s.committed.directory).as_posix():sha(p.read_bytes()) for p in s.committed.directory.rglob('*') if p.is_file()};result=sessions.tool(s.id,'fixture','write',identity=s.identity,generation_id=s.generation_id,token=s.token);after={p.relative_to(s.committed.directory).as_posix():sha(p.read_bytes()) for p in s.committed.directory.rglob('*') if p.is_file()};assert before==after;answer({'status':'passed','generationUnchanged':True,'result':result,'privateOutputExists':(s.directory/'work/presentation/tool-output.txt').is_file()})
                elif op=='audit':
                    generations={}
                    for path in artifacts.rglob('generations/*/manifest.json'):
                        directory=path.parent;manifest=json.loads(path.read_bytes());publisher.validate_files(directory,manifest);hashes={p.relative_to(directory).as_posix():sha(p.read_bytes()) for p in directory.rglob('*') if p.is_file()}
                        generation_id = manifest['generationId']
                        if generation_id in all_hashes:assert all_hashes[generation_id]==hashes,'COMMITTED_GENERATION_MUTATED'
                        all_hashes[generation_id]=hashes;generations[generation_id]=hashes
                        for p in directory.rglob('*'):
                            if p.is_file() and p.suffix in ('.html','.json','.js','.css','.typ'):assert b'release-private-test-token' not in p.read_bytes()
                    answer({'status':'passed','generations':generations,'privateSessionCount':len(sessions.sessions),'errors':errors})
                elif op=='pin':answer({'url':service.open_pinned(identity,command['generationId'],enabled_runtimes=('fixture',))})
                elif op=='close':answer({'status':'closing'});break
                else:raise ValueError(op)
            except Exception as error:errors.append(str(error));answer({'status':'failed','error':str(error),'code':getattr(error,'code',None)})
    finally:
        progress_stop.set()
        watcher.disable()
        for thread in (watcher.thread,watcher.page_monitor.monitor_thread):
            if thread:thread.join(timeout=12)
        service.close();sessions.close()
        assert all(v.process.poll() is not None for s in sessions.sessions.values() for v in s.launches.values())
        (out/'worker-results.json').write_text(json.dumps({'status':'closed','inputFingerprint':load_contracts()['manifest']['inputFingerprint'],'graphUuid':identity.graph_uuid,'errors':errors,'watchError':watcher.last_error,'watchResults':len(watcher.results),'transportRequests':ui.gateway.request_count,'maxRssKiB':__import__('resource').getrusage(__import__('resource').RUSAGE_SELF).ru_maxrss,'messages':messages,'immutableGenerations':all_hashes,'sessionsStopped':True},indent=2)+'\n')
if __name__=='__main__':main()
