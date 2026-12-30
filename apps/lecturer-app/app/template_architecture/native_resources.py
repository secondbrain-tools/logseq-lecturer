"""Intrinsic Lecturer resources participate in every composition snapshot."""
from importlib import resources
from pathlib import Path
import hashlib,json
from app.logseq.native import NativeDataError
from .models import ArtifactManifest,ArtifactType


def intrinsic_roots():
    return (Path(str(resources.files('app.renderer').joinpath('resources'))),
            Path(str(resources.files('app').joinpath('fonts'))))


def core_artifact(target=None):
    source=Path(str(resources.files('app.renderer').joinpath('resources')))
    data=json.loads((source/'compiler.json').read_bytes())
    if data['fontManifestSha256']!=hashlib.sha256(resources.files('app').joinpath('fonts/manifest.json').read_bytes()).hexdigest():
        raise NativeDataError('CORE_FONT_QUALIFICATION_MISMATCH')
    css=['presentation-base.html','native.css','tables.css',*[p.relative_to(source).as_posix() for p in sorted((source/'table-designs').glob('*.css'))],*[p.relative_to(source).as_posix() for p in sorted((source/'runtime').glob('*')) if p.is_file()]]
    includes=tuple(['native.typ','compiler.json'] if target=='document' else css if target=='presentation' else [*css,'native.typ','compiler.json'])
    if target=='document':
        roles={'layout-resource':'native.typ','view-resource':'native.typ','tone-resource':'native.typ',
               'document-flow-module':'native.typ','independent-grid-module':'native.typ','typst-compiler':'compiler.json',
               'table-view-resource':'native.typ','table-renderer':'native.typ'}
    else:
        roles={'layout-css':'native.css','layout-resource':'native.css','view-resource':'native.css','tone-resource':'native.css',
               'table-view-resource':['tables.css',*[f'table-designs/topic-{view}-table.css' for view in ['band','panel','lane','card','showcase','step','tag','outline']]],
               'table-renderer':'tables.css'}
    return ArtifactManifest('lecturer-native',ArtifactType.APP,name='Lecturer native renderer',source=source,output_root='resources',
                            resources=roles,include_paths=(*includes, 'LECTURER-LICENSE.txt'))

def font_artifact():
    from app.compiler import font_resources
    source=Path(str(resources.files('app').joinpath('fonts')))
    names=tuple(font_resources())
    return ArtifactManifest('lecturer-native-fonts',ArtifactType.APP,name='Qualified Lecturer fonts',source=source,output_root='resources/fonts',resources={'font-manifest':'manifest.json','font-files':[n for n in names if n.endswith('.ttf')]},include_paths=names)
