"""Exercise installed and external converter selection through real subprocesses."""
import hashlib
from pathlib import Path
import shutil
import sys

import pytest

from app.logseq.assets import SnapshotAsset
from app.logseq.native import NativeDataError
from app.media import converters


def asset(kind, data):
    return SnapshotAsset(kind, 'assets/example.' + kind, kind, hashlib.sha256(data).hexdigest(),
                         data, ('owner',))


MERMAID = asset('mermaid', b'graph LR; Start-->Finish')
DRAWIO = asset('drawio', b'<mxfile><diagram><mxGraphModel><root/></mxGraphModel></diagram></mxfile>')


def install(directory, label):
    # Distinct output reveals which executable and which adjacent editor ran.
    qjs = directory / 'qjs'
    drawio = directory / 'drawio/drawio'
    (drawio.parent / 'resources').mkdir(parents=True, exist_ok=True)
    (drawio.parent / 'resources/app.asar').write_text(label + '\n')
    qjs.write_text(f'''#!/bin/sh
echo '<svg><text>{label}</text></svg>'
''')
    drawio.write_text('''#!/bin/sh
[ "$DRAWIO_DISABLE_UPDATE" = true ] || exit 1
while [ "$#" -gt 0 ] && [ "$1" != --output ]; do shift; done
read -r label < "${0%/*}/resources/app.asar" || exit 1
echo "<svg><text>$label</text></svg>" > "$2"
''')
    qjs.chmod(0o755)
    drawio.chmod(0o755)
    return drawio


@pytest.fixture
def appdir(tmp_path, monkeypatch):
    root = tmp_path / 'moved installation'
    prefix = root / 'python'
    media = prefix / 'lib/python3.13/site-packages/app/media'
    shutil.copytree(Path(converters.__file__).parent, media, ignore=shutil.ignore_patterns('__pycache__'))
    monkeypatch.setattr(converters, '__file__', str(media / 'converters.py'))
    monkeypatch.setattr(sys, 'prefix', str(prefix))
    monkeypatch.setattr(sys, 'base_prefix', str(prefix))
    (root / 'AppRun').touch()
    (root / 'lecturer.desktop').touch()
    install(root / 'converters', 'bundled')
    install(tmp_path / 'converters', 'external')
    monkeypatch.chdir(tmp_path)
    monkeypatch.setenv('PATH', str(tmp_path / 'converters'))
    return root


def test_installed_quickjs_wins_over_path_and_tracks_executable_changes(appdir, tmp_path):
    processor = converters.NativeMediaProcessor(tmp_path / 'cache')
    before = processor.tool_descriptors([MERMAID])
    assert 'bundled' in processor.convert(MERMAID).path.read_text()
    install(appdir / 'converters', 'replacement')
    assert before != processor.tool_descriptors([MERMAID])
    assert 'replacement' in processor.convert(MERMAID).path.read_text()


def test_external_editor_changes_invalidate_only_drawio_exports(appdir, tmp_path):
    executable = tmp_path / 'converters/drawio/drawio'
    processor = converters.NativeMediaProcessor(tmp_path / 'cache', drawio=executable, drawio_version='32.6.1')
    assert 'external' in processor.convert(DRAWIO).path.read_text()
    flow = processor.convert(MERMAID)
    assert 'bundled' in flow.path.read_text()
    editor = executable.parent / 'resources/app.asar'
    editor.write_text('replacement\n')
    assert 'replacement' in processor.convert(DRAWIO).path.read_text()
    assert processor.convert(MERMAID).key == flow.key
    editor.unlink()
    with pytest.raises(NativeDataError, match='DRAWIO_BUNDLE_UNAVAILABLE'):
        processor.tool_descriptors([DRAWIO])


@pytest.mark.parametrize('path, version', [(None, None), ('drawio', '31.0.0'), ('drawio', None),
                                          (None, '32.6.1'), ('missing', '32.6.1')])
def test_missing_or_invalid_settings_ignore_neighboring_drawio(appdir, tmp_path, path, version):
    executable = tmp_path / 'converters/drawio' / path if path else None
    processor = converters.NativeMediaProcessor(tmp_path / 'cache', drawio=executable, drawio_version=version)
    with pytest.raises(NativeDataError, match='DRAWIO_TOOL_UNQUALIFIED'):
        processor.tool_descriptors([DRAWIO])


@pytest.mark.parametrize('installation', ['venv', 'outside-prefix', 'standalone'])
def test_wheel_ignores_neighboring_converters(appdir, tmp_path, monkeypatch, installation):
    if installation == 'venv':
        monkeypatch.setattr(sys, 'base_prefix', '/usr')
    elif installation == 'outside-prefix':
        monkeypatch.setattr(converters, '__file__', str(Path(__file__).parents[2] / 'app/media/converters.py'))
    else:
        (appdir / 'lecturer.desktop').unlink()
    processor = converters.NativeMediaProcessor(tmp_path / 'cache')
    assert 'external' in processor.convert(MERMAID).path.read_text()
    with pytest.raises(NativeDataError, match='DRAWIO_TOOL_UNQUALIFIED'):
        processor.tool_descriptors([DRAWIO])
    executable = tmp_path / 'converters/drawio/drawio'
    configured = converters.NativeMediaProcessor(tmp_path / 'cache', drawio=executable, drawio_version='32.6.1')
    assert 'external' in configured.convert(DRAWIO).path.read_text()


def test_dev_launcher_uses_only_prepared_quickjs_without_path(appdir, tmp_path, monkeypatch):
    monkeypatch.setattr(sys, 'base_prefix', '/usr')
    monkeypatch.setenv('LECTURER_DEV_CONVERTERS', str(appdir / 'converters'))
    monkeypatch.setenv('PATH', '')
    processor = converters.NativeMediaProcessor(tmp_path / 'cache')
    assert 'bundled' in processor.convert(MERMAID).path.read_text()
    with pytest.raises(NativeDataError, match='DRAWIO_TOOL_UNQUALIFIED'):
        processor.convert(DRAWIO)


def test_missing_bundled_converter_does_not_run_path_tool(appdir, tmp_path):
    (appdir / 'converters/qjs').unlink()
    processor = converters.NativeMediaProcessor(tmp_path / 'cache')
    with pytest.raises(NativeDataError, match='MERMAID_TOOL_UNAVAILABLE') as failure:
        processor.tool_descriptors([MERMAID])
    assert failure.value.source_uuid == 'owner'


def test_video_still_requires_external_ffmpeg(appdir, tmp_path, monkeypatch):
    monkeypatch.setenv('PATH', '')
    processor = converters.NativeMediaProcessor(tmp_path / 'cache')
    with pytest.raises(NativeDataError, match='MEDIA_TOOL_UNAVAILABLE'):
        processor.tool_descriptors([asset('mp4', b'movie')])
