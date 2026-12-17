"""Hash-qualified Typst packages shipped for completely offline compilation."""
import hashlib,json
from importlib import resources
from pathlib import Path
from app.logseq.native import NativeDataError

def package_directory():
    root=Path(str(resources.files('app').joinpath('typst-packages')))
    manifest=json.loads((root/'manifest.json').read_bytes())
    for name,digest in manifest['files'].items():
        path=root/name
        if path.is_symlink() or not path.resolve().is_relative_to(root.resolve()) or hashlib.sha256(path.read_bytes()).hexdigest()!=digest:raise NativeDataError('TYPST_PACKAGE_INTEGRITY_ERROR')
    return root
