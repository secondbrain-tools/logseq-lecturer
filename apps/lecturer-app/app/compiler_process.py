"""Bounded and cancellable compilation into a generation-private workspace."""
from pathlib import Path
from time import monotonic
from uuid import uuid4
import json,os,signal,subprocess,sys
from .logseq.native import NativeDataError

class CompilationError(NativeDataError):
    def __init__(self,code,detail):super().__init__(code);self.detail=detail
    def __str__(self):return self.code+': '+self.detail

def _run_worker(request,*,cancel,timeout,failure,limit):
    worker=Path(__file__).with_name('compiler_worker.py').resolve()
    process=subprocess.Popen([sys.executable,'-I','-B',str(worker)],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,cwd=Path(__file__).parent,start_new_session=True)
    deadline=monotonic()+timeout
    try:
        sent=False
        while True:
            if cancel is not None and cancel.is_set():raise NativeDataError('GENERATION_CANCELLED')
            remaining=deadline-monotonic()
            if remaining<=0:raise NativeDataError(limit)
            try:
                stdout,stderr=process.communicate(request if not sent else None,timeout=min(.2,remaining));break
            except subprocess.TimeoutExpired:sent=True
        if process.returncode:raise CompilationError(failure,stderr.decode(errors='replace')[:3000])
        return stdout
    finally:
        if process.poll() is None:
            try:os.killpg(process.pid,signal.SIGTERM)
            except ProcessLookupError:pass
            try:process.wait(timeout=2)
            except subprocess.TimeoutExpired:
                try:os.killpg(process.pid,signal.SIGKILL)
                except ProcessLookupError:pass
                process.wait(timeout=2)
        for stream in (process.stdin,process.stdout,process.stderr):
            if stream is not None and not stream.closed:stream.close()


_FACES={}


def read_font_faces(paths,*,cancel=None,timeout=60):
    """Faces of font files, read by the Typst binding in the bounded worker; cached by file content."""
    import hashlib
    if not 0<timeout<=300:raise ValueError('COMPILER_TIMEOUT_INVALID')
    paths=[Path(p).resolve() for p in paths];digests={p:hashlib.sha256(p.read_bytes()).hexdigest() for p in paths}
    missing=[p for p in paths if digests[p] not in _FACES]
    if missing:
        stdout=_run_worker(json.dumps({'kind':'font-faces','paths':[str(p) for p in missing]}).encode(),cancel=cancel,timeout=timeout,failure='FONT_READ_FAILED',limit='FONT_READ_TIMEOUT')
        for path,faces in json.loads(stdout).items():_FACES[digests[Path(path)]]=tuple(tuple(face) for face in faces)
    return {str(p):_FACES[digests[p]] for p in paths}


def compile_bounded(source,*,root,timestamp,cancel=None,timeout=120,format='pdf',fonts='workspace',font_directories=()):
    if not 0<timeout<=300:raise ValueError('COMPILER_TIMEOUT_INVALID')
    if format not in ('pdf','svg','html') or fonts not in ('workspace','packaged'):raise ValueError('COMPILER_OPTIONS_UNQUALIFIED')
    root=Path(root).resolve();source=Path(source).resolve();output=root/('.compiler-'+str(uuid4())+'.'+format)
    request=json.dumps({'source':str(source),'root':str(root),'output':str(output),'timestamp':timestamp.isoformat(),'format':format,'fonts':fonts,'fontDirectories':list(font_directories)}).encode()
    worker=Path(__file__).with_name('compiler_worker.py').resolve();process=subprocess.Popen([sys.executable,'-I','-B',str(worker)],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,cwd=root,start_new_session=True)
    deadline=monotonic()+timeout
    try:
        sent=False
        while True:
            if cancel is not None and cancel.is_set():raise NativeDataError('GENERATION_CANCELLED')
            remaining=deadline-monotonic()
            if remaining<=0:raise NativeDataError('TYPST_COMPILE_TIMEOUT')
            try:
                stdout,stderr=process.communicate(request if not sent else None,timeout=min(.2,remaining));break
            except subprocess.TimeoutExpired:sent=True
        if cancel is not None and cancel.is_set():raise NativeDataError('GENERATION_CANCELLED')
        if process.returncode:raise CompilationError('TYPST_COMPILE_FAILED',stderr.decode(errors='replace')[:3000])
        if not output.is_file() or output.is_symlink() or output.stat().st_size>256*1024*1024:raise NativeDataError('TYPST_OUTPUT_INVALID')
        return output.read_bytes()
    finally:
        # While the direct child is unreaped its process group cannot be reused.
        if process.poll() is None:
            try:os.killpg(process.pid,signal.SIGTERM)
            except ProcessLookupError:pass
            try:process.wait(timeout=2)
            except subprocess.TimeoutExpired:
                try:os.killpg(process.pid,signal.SIGKILL)
                except ProcessLookupError:pass
                process.wait(timeout=2)
        output.unlink(missing_ok=True)
        for stream in (process.stdin,process.stdout,process.stderr):
            if stream is not None and not stream.closed:stream.close()
