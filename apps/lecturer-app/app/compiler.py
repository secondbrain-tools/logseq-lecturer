"""Qualified Python Typst boundary shared by source formatting and document jobs."""
from datetime import datetime,timezone
from functools import lru_cache
from importlib import metadata,resources
import json
from pathlib import Path
import tempfile

class CompilerError(RuntimeError):pass

@lru_cache(maxsize=1)
def compiler_version():
    import typst
    if metadata.version('typst')!='0.15.0':raise CompilerError('TYPST_BINDING_INCOMPATIBLE')
    with tempfile.TemporaryDirectory(prefix='lecturer-typst-version-') as directory:
        source=Path(directory)/'version.typ';source.write_text('#assert(sys.version == version(0,15,0))')
        # A fresh worker checks the version on every compile. This expression
        # needs no fonts, so avoid enumerating the host's font directories.
        actual = json.loads(typst.eval(str(source), 'repr(sys.version)',
                                       font_paths=[], ignore_system_fonts=True))
    if actual!='version(0, 15, 0)':raise CompilerError('TYPST_COMPILER_INCOMPATIBLE')
    return actual

def compile_document(source,*,root=None,package_path=None,timestamp=None,format='pdf',font_paths=None):
    import typst
    compiler_version();source=Path(source).resolve();root=Path(root or source.parent).resolve()
    if not source.is_relative_to(root):raise CompilerError('TYPST_SOURCE_OUTSIDE_ROOT')
    if format not in ('pdf','html','svg'):raise CompilerError('TYPST_FORMAT_UNQUALIFIED')
    if package_path is None:
        from .compiler_packages import package_directory
        package_path=package_directory()
    font_resources()
    fonts=resources.files('app').joinpath('fonts')
    try:
        # The binding accepts whole-second timestamps. A real export clock carries
        # microseconds even though document dates and Typst metadata do not.
        instant=(timestamp or datetime.fromtimestamp(0,timezone.utc)).replace(microsecond=0)
        return typst.compile(str(source),root=str(root),format=format,font_paths=[str(p) for p in font_paths] if font_paths is not None else [str(fonts)],ignore_system_fonts=True,package_path=str(package_path) if package_path else None,package_cache_path=str(package_path) if package_path else None,timestamp=instant)
    except Exception as error:raise CompilerError('TYPST_COMPILE_FAILED: '+str(error)) from error


def font_faces(paths):
    """The faces that the Typst binding finds in each font file: {path: [(family, weight, style)]}.

    The binding searches directories only, so each file is read from a directory of its own.
    """
    import shutil
    import typst
    result={}
    with tempfile.TemporaryDirectory(prefix='lecturer-font-faces-') as directory:
        for index,path in enumerate(paths):
            path=Path(path)
            folder=Path(directory)/str(index);folder.mkdir()
            shutil.copyfile(path,folder/('face'+path.suffix.lower()))
            found=typst.Fonts(include_system_fonts=False,include_embedded_fonts=False,font_paths=[str(folder)]).fonts()
            result[str(path)]=[(face.family,int(face.weight),str(face.style)) for face in found]
    return result


def font_resources(bundle=None):
    """Exact bundled font bytes; no implicit machine-specific font inputs."""
    import hashlib
    root=resources.files('app').joinpath('fonts') if bundle is None else None
    def read(name):
        if bundle is None:return root.joinpath(name).read_bytes()
        data=bundle.get('resources/fonts/'+name)
        if not isinstance(data,bytes):raise CompilerError('CAPTURED_FONT_RESOURCE_REQUIRED')
        return data
    manifest_bytes=read('manifest.json')
    manifest=json.loads(manifest_bytes);result={'manifest.json':manifest_bytes}
    for name,expected in manifest['files'].items():
        if '/' in name or '\\' in name or not name.endswith('.ttf'):raise CompilerError('FONT_MANIFEST_INVALID')
        data=read(name)
        if hashlib.sha256(data).hexdigest()!=expected:raise CompilerError('FONT_RESOURCE_INTEGRITY_ERROR')
        result[name]=data
    result[manifest['license']]=read(manifest['license'])
    return result
