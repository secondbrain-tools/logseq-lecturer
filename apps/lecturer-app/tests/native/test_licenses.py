import json
import tkinter as tk
from unittest.mock import Mock, patch

import pytest

from app.ui.licenses import LicenseWindow, load_notices, show_licenses


def test_installed_scopes_and_links(tmp_path):
    entry = dict(name='example', version='1', license='MIT', url='https://example.org',
                 changes='None.', obligations='Keep notice.', text='MIT license')
    with pytest.raises(FileNotFoundError):
        load_notices(tmp_path)
    (tmp_path/'notices.json').write_text(json.dumps([entry]))
    assert load_notices(tmp_path) == [entry]
    (tmp_path/'runtime.json').write_text(json.dumps([{**entry,'name':'runtime'}]))
    assert len(load_notices(tmp_path)) == 2
    (tmp_path/'runtime.json').write_text(json.dumps([{**entry,'url':'file:///etc/hosts'}]))
    with pytest.raises(ValueError):
        load_notices(tmp_path)


def test_missing_notice_is_recoverable():
    with patch('app.ui.licenses.load_notices', side_effect=FileNotFoundError), \
         patch('app.ui.licenses.messagebox.showerror') as error:
        assert show_licenses(None) is None
        assert 'THIRD-PARTY-NOTICES.html' in error.call_args.args[1]


def test_local_search_only_opens_explicit_link():
    try:
        root = tk.Tk()
    except tk.TclError:
        pytest.skip('Display required')
    root.withdraw()
    try:
        opener = Mock()
        row = dict(name='certifi', version='1', license='MPL-2.0', text='License text',
                   changes='None.', obligations='Source available.',url='https://example.org')
        window = LicenseWindow(root,[row],opener)
        window.query.set('unknown')
        assert window.link.instate(['disabled'])
        window.query.set('mpl')
        assert 'License text' in window.detail.get('1.0','end')
        opener.assert_not_called()
        window.link.invoke()
        opener.assert_called_once_with(row['url'])
    finally:
        root.destroy()


def test_presentation_keeps_redistribution_notices(tmp_path):
    from test_app_components import (app_component_fixture, DEMO_APP, DEMO_COMPONENTS,
                                     PageHeaderSelection)
    with app_component_fixture(tmp_path, DEMO_APP, DEMO_COMPONENTS) as (processor, identity):
        result = processor.export(identity, requested=('presentation',), requests={
            'presentation': PageHeaderSelection(apps=(DEMO_APP,))})
    output = result.generation.directory / 'presentation'
    assert 'Hakim El Hattab' in (output/'resources/runtime/REVEAL-LICENSE.txt').read_text()
    assert 'Ivan Sagalaev' in (output/'resources/runtime/HIGHLIGHT-LICENSE.txt').read_text()
    assert 'MIT License' in (output/'apps'/DEMO_APP/'app/three-license.txt').read_text()
    for font in output.rglob('*.woff'):
        assert 'SIL Open Font License' in (font.parent/'LICENSE').read_text()
