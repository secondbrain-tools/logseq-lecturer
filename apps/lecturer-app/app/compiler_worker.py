"""Single-use, isolated Python Typst process. This is not a production Node dependency."""
import json,sys
from pathlib import Path
from datetime import datetime
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from app.compiler import compile_document,font_faces

def main():
    request=json.load(sys.stdin)
    if request.get('kind')=='font-faces':
        # ship-fonts-with-themes: report the faces of declared font files on stdout.
        paths=request.get('paths')
        if not isinstance(paths,list) or any(not isinstance(p,str) or not Path(p).is_file() for p in paths):raise ValueError('FONT_FACES_REQUEST_INVALID')
        sys.stdout.write(json.dumps(font_faces(paths)));return 0
    root=Path(request['root']).resolve();source=Path(request['source']).resolve();output=Path(request['output']).absolute()
    if not source.is_relative_to(root) or not output.is_relative_to(root) or output.exists() or output.is_symlink():raise ValueError('COMPILER_WORKSPACE_REQUIRED')
    format=request.get('format','pdf')
    # ship-fonts-with-themes: directories of shipped families, inside the workspace, after the bundled fonts.
    shipped=[(root/name).resolve() for name in request.get('fontDirectories',[])]
    if any(not d.is_relative_to(root/'resources/theme-fonts') or not d.is_dir() for d in shipped):raise ValueError('COMPILER_FONT_DIRECTORY_INVALID')
    if format not in ('pdf','svg','html'):raise ValueError('COMPILER_FORMAT_UNQUALIFIED')
    data=compile_document(source,root=root,format=format,font_paths=None if request.get('fonts')=='packaged' else [root/'resources/fonts']+shipped,timestamp=datetime.fromisoformat(request['timestamp']))
    if isinstance(data,list):
        if len(data)!=1:raise ValueError('COMPILER_SINGLE_SVG_REQUIRED')
        data=data[0]
    if not isinstance(data,bytes) or len(data)>256*1024*1024:raise ValueError('COMPILER_OUTPUT_LIMIT')
    with output.open('xb') as stream:stream.write(data)
    return 0

if __name__=='__main__':
    try:raise SystemExit(main())
    except Exception as error:sys.stderr.write(str(error)[:3000]+'\n');raise SystemExit(1)
