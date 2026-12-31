"""Launch the development app with the AppImage's private QuickJS-NG runtime."""
import errno
import os
import sys
import tempfile
from pathlib import Path

from appimage import R, install_quickjs, strip_file
from license_inputs import check_converters, file_digest


def development_tools():
    revision = file_digest(R / 'licenses/texts/diagram-files.json')
    cache = R / '.cache/diagram-tools'
    target = cache / revision
    if not target.exists():
        print('Preparing QuickJS-NG for development…', file=sys.stderr)
        cache.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=cache) as tmp:
            stage = Path(tmp)
            strip_file(install_quickjs(stage / 'converters'))
            check_converters(stage)
            try:
                stage.rename(target)
            except OSError as error:
                if error.errno != errno.ENOTEMPTY:
                    raise
                # A concurrent launch published this revision first.
                check_converters(target)
    else:
        check_converters(target)
    return target / 'converters'


if __name__ == '__main__':
    os.environ['LECTURER_DEV_CONVERTERS'] = str(development_tools())
    os.execv(sys.executable, [sys.executable, '-m', 'app', *sys.argv[1:]])
