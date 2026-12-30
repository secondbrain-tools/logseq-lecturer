"""Cross-version reuse and progress in the media adapter."""
import hashlib
import json
from pathlib import Path
import sys
from unittest.mock import patch

from PIL import Image
import pytest

from app.logseq.assets import SnapshotAsset
from app.logseq.native import NativeDataError, fingerprint
from app.media import converters
from app.performance import export_progress


def video():
    data = b'fixture movie'
    return SnapshotAsset('video', 'assets/video.mp4', 'mp4', hashlib.sha256(data).hexdigest(),
                         data, ('owner',))


@pytest.mark.parametrize('previous', converters._V2_CONVERTERS)
def test_compatible_video_is_verified_without_encoding(tmp_path, previous):
    processor = converters.NativeMediaProcessor(tmp_path)
    asset = video()
    tools = {'pillow': Image.__version__, 'ffmpeg': 'fixture'}
    settings = {'thumbnail': (640, 640), 'posterFrame': 0, 'allLayers': False,
                'browserVideo': True, 'documentSvg': False,
                'implementation': [previous, converters._V2_MODULES['diagrams.py'],
                                   converters._V2_MODULES['svg_pdf.py']]}
    key = asset.derivative_key('native-media-v2', fingerprint(tools), settings)
    folder = tmp_path / 'derivatives' / key
    folder.mkdir(parents=True)
    path = folder / 'video.webm'
    path.write_bytes(b'old verified video')
    path.chmod(0o444)
    (folder / 'derivative.json').write_text(json.dumps({
        'key': key, 'sourceSha256': asset.sha256, 'tools': tools,
        'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}))
    log = []
    with patch.object(converters, 'run_converter', return_value='fixture') as run, \
         patch.object(converters, 'transform', side_effect=AssertionError('unexpected conversion')), \
         export_progress(log.append):
        assert processor.convert(asset, browser_video=True).path == path
        run.assert_called_once()
        assert run.call_args.args[0][-1] == '-version'
        assert log == ['Reused cached video.webm']
        path.chmod(0o644)
        path.write_bytes(b'bad verified video')
        path.chmod(0o444)
        with pytest.raises(NativeDataError, match='MEDIA_CACHE_INTEGRITY_ERROR'):
            processor.convert(asset, browser_video=True)


def test_video_key_depends_on_conversion_and_ignores_diagnostics(monkeypatch):
    def keys(**settings):
        return list(converters._derivative_keys(video(), {'ffmpeg': 'fixture'}, settings, 'video', None))
    original = keys(browserVideo=True)
    assert len(original) == 3
    assert set(original).isdisjoint(keys(browserVideo=False))
    read = Path.read_bytes
    def changed(path):
        return read(path) + b'\n# changed' if path.name in files else read(path)
    files = {'converters.py', 'diagrams.py', 'svg_pdf.py'}
    monkeypatch.setattr(Path, 'read_bytes', changed)
    assert keys(browserVideo=True) == original
    files.add('transforms.py')
    changed_keys = keys(browserVideo=True)
    assert len(changed_keys) == 1
    assert changed_keys[0] not in original


def test_encoding_reports_progress_then_reuses_verified_bytes(tmp_path):
    def run(args, **options):
        if args[-1] == '-version':
            return 'fixture'
        assert '-i' in args and 'libvpx-vp9' in args
        Path(args[-1]).write_bytes(b'webm' * 32)
    log = []
    with patch.object(converters, 'run_converter', side_effect=run) as command, export_progress(log.append):
        first = converters.NativeMediaProcessor(tmp_path).convert(video(), browser_video=True)
        again = converters.NativeMediaProcessor(tmp_path).convert(video(), browser_video=True)
    assert first == again
    assert command.call_count == 3
    assert log[0] == 'Encode presentation video with FFmpeg — started'
    assert log[1].startswith('Encode presentation video with FFmpeg — completed in')
    assert log[2] == 'Reused cached video.webm'


def test_slow_converter_reports_wait_and_retains_deadline():
    log = []
    with export_progress(log.append), patch.object(converters, 'monotonic', side_effect=[0, 0, 5, 6]):
        with pytest.raises(NativeDataError, match='MEDIA_CONVERTER_TIMEOUT'):
            converters.run_converter([sys.executable, '-c', 'import time; time.sleep(10)'], timeout=6)
    assert log == ['Media converter still running — 5 s elapsed, timeout 6 s']
