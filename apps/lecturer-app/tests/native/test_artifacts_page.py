"""The Artifacts tab: one table, selection-based actions, an empty state and a read-only runtime line (F32-F35)."""
import re
import tkinter as tk
from types import SimpleNamespace
from unittest.mock import patch
from uuid import uuid4

import pytest

from app.artifacts.models import ArtifactStore
from app.artifacts.publisher import GenerationPublisher, sha, writable_tree_remove
from app.logseq.native import PublicationIdentity
from test_artifact_store import publish


@pytest.fixture
def publisher(tmp_path):
    p = GenerationPublisher(tmp_path / 'artifacts', session_validator=lambda *args: True)
    yield p
    writable_tree_remove(p.root)


@pytest.fixture
def root():
    try:
        window = tk.Tk()
    except tk.TclError:
        pytest.skip('Tk display unavailable')
    from app.ui import theme
    theme.apply(window)
    window.geometry('900x500')
    yield window
    window.destroy()


def _page(root, publisher, **options):
    from app.artifacts.ui import ArtifactsPage
    calls = {'settings': [], 'publish': [], 'opened': []}
    yaml = SimpleNamespace(get_artifact_enabled_runtimes=lambda: ['code-server'],
                           get_output_filename_max_length=lambda: 0)
    page = ArtifactsPage(root, config={}, store=ArtifactStore(publisher=publisher), yaml_config=yaml,
                         open_settings=lambda page: calls['settings'].append(page),
                         show_publish=lambda: calls['publish'].append(True),
                         open_path=lambda path: calls['opened'].append(path), **options)
    page.pack(fill='both', expand=True)
    root.update()
    return page, calls


def _buttons(page):
    return {str(b.cget('text')): str(b.cget('state')) for b in page.action_buttons}


def test_the_table_names_publications_without_identifiers(root, publisher):
    graph = str(uuid4())
    publish(publisher, PublicationIdentity(graph, str(uuid4())), title='Lecture 1')
    publish(publisher, PublicationIdentity(graph, str(uuid4())), title='Handout',
            enabled=('document',), requested=('document',))
    page, _calls = _page(root, publisher)
    table = page.table
    assert [table.heading(c, 'text') for c in table['columns']] == ['Name', 'Type', 'Updated', 'Status']
    rows = {table.set(i, 'name'): table.set(i, 'type') for i in table.get_children()}
    assert rows == {'Lecture 1': 'Presentation', 'Handout': 'Document'}
    every_cell = ' '.join(str(v) for i in table.get_children() for v in table.item(i, 'values'))
    assert graph[:8] not in every_cell and '[P]' not in every_cell
    lecture = next(i for i in table.get_children() if table.set(i, 'name') == 'Lecture 1')
    assert re.fullmatch(r'\d{4}-\d\d-\d\d \d\d:\d\d', table.set(lecture, 'updated'))
    assert table.set(lecture, 'status') == 'Slides and PDF up to date'
    assert not any(w.winfo_class() in ('Canvas', 'Listbox') for w in _descendants(page))


def test_a_kept_pdf_reads_as_from_an_earlier_run(root, publisher):
    identity = PublicationIdentity(str(uuid4()), str(uuid4()))
    publish(publisher, identity, title='Lecture 2')
    publish(publisher, identity, title='Lecture 2', requested=('presentation',), pdf_fp=sha(b'changed'))
    page, _calls = _page(root, publisher)
    [row] = page.table.get_children()
    assert page.table.set(row, 'status') == 'Slides up to date · PDF out of date, from an earlier run'


def test_actions_follow_the_selection_and_use_full_labels(root, publisher):
    publish(publisher, PublicationIdentity(str(uuid4()), str(uuid4())), title='Lecture 1')
    publish(publisher, PublicationIdentity(str(uuid4()), str(uuid4())), title='Handout',
            enabled=('document',), requested=('document',))
    page, calls = _page(root, publisher)
    assert _buttons(page) == {'Present existing slides': 'disabled', 'Open PDF': 'disabled',
                              'Show in folder': 'disabled', 'Remove from list': 'disabled'}
    rows = {page.table.set(i, 'name'): i for i in page.table.get_children()}
    page.table.selection_set(rows['Handout'])
    root.update()
    assert _buttons(page) == {'Present existing slides': 'disabled', 'Open PDF': 'normal',
                              'Show in folder': 'normal', 'Remove from list': 'normal'}
    page.table.selection_set(rows['Lecture 1'])
    root.update()
    assert _buttons(page)['Present existing slides'] == 'normal'
    page.table.selection_set(rows['Handout'])
    page.open_pdf()
    assert calls['opened'] == [page.selected().pdf_path]
    page.table.selection_set(rows['Lecture 1'])
    for sequence in ('<Return>', '<Double-1>'):
        assert 'activate' in page.table.bind(sequence)
    with patch('app.presentation.opening.open_detached_presentation') as present:
        page.activate()
    assert present.call_args.args[1] == page.selected().identity


def test_remove_from_list_asks_and_keeps_the_files(root, publisher):
    publish(publisher, PublicationIdentity(str(uuid4()), str(uuid4())), title='Lecture 1')
    page, _calls = _page(root, publisher)
    [row] = page.table.get_children()
    page.table.selection_set(row)
    folder = page.selected().output_dir
    with patch('app.artifacts.ui.messagebox.askyesno', return_value=True) as ask:
        page.remove_selected()
    title, message = ask.call_args.args
    assert title == 'Remove from list' and 'files stay' in message
    assert page.table.get_children() == ()
    import os
    assert os.path.isdir(folder)


def test_failures_show_inline_not_in_an_error_dialog(root, publisher):
    publish(publisher, PublicationIdentity(str(uuid4()), str(uuid4())), title='Lecture 1')
    page, _calls = _page(root, publisher)
    [row] = page.table.get_children()
    page.table.selection_set(row)
    with patch('app.presentation.opening.open_detached_presentation', side_effect=RuntimeError('port busy')), \
            patch('app.artifacts.ui.messagebox.showerror') as error:
        page.present()
    assert not error.called
    assert page.message.get() == 'Could not present Lecture 1: port busy'


def test_an_empty_list_explains_itself_and_offers_publish(root, publisher):
    page, calls = _page(root, publisher)
    assert page.empty.winfo_ismapped()
    assert 'No artifacts yet' in page.empty_text.cget('text')
    page.empty_button.invoke()
    assert calls['publish'] == [True]
    publish(publisher, PublicationIdentity(str(uuid4()), str(uuid4())), title='Lecture 1')
    page.refresh()
    root.update()
    assert not page.empty.winfo_ismapped()


def test_runtimes_are_shown_read_only_and_changed_in_settings(root, publisher):
    page, calls = _page(root, publisher)
    assert page.runtime_text.get() == 'Presentation runtimes: Code Server'
    assert not any(w.winfo_class() == 'Listbox' for w in _descendants(page))
    page.runtime_button.invoke()
    assert calls['settings'] == ['runtime-options']


def _descendants(widget):
    for child in widget.winfo_children():
        yield child
        yield from _descendants(child)


# --------------------------------------------------------------- resolve-main-window-critique, task 2.2

def test_a_presentation_generated_as_pdf_only_keeps_its_type(root, publisher):
    """Critique 2, N16: the type follows the Publication's targets, not an existing HTML file."""
    publish(publisher, PublicationIdentity(str(uuid4()), str(uuid4())), title='Lecture 4', requested=('document',))
    page, _calls = _page(root, publisher)
    assert page.table.item(page.table.get_children()[0], 'values')[1] == 'Presentation'


def test_present_goes_through_the_window_command(root, publisher):
    """Critique 2, N15: the Artifacts tab hands Present to the main window's command."""
    identity = PublicationIdentity(str(uuid4()), str(uuid4()))
    publish(publisher, identity, title='Lecture 1')
    presented = []
    page, _calls = _page(root, publisher, present=lambda identity, output_directory: presented.append(identity))
    page.table.selection_set(page.table.get_children()[0])
    root.update()
    with patch('app.presentation.opening.open_detached_presentation') as direct:
        page.present()
    assert presented == [identity]
    direct.assert_not_called()


def test_the_updated_column_fits_its_date(root, publisher):
    """resolve-main-window-critique, task 6.3 (critique 2, N39): the fixed 130 px left 3 px for the cell
    padding of a 127 px date, so the time was cut."""
    from tkinter import font as tkfont
    page = _page(root, publisher)[0]
    sample = tkfont.nametofont('TkDefaultFont', root).measure('2026-12-10 15:34')
    width = int(page.table.column('updated', 'width'))
    assert sample + 12 <= width <= sample + 32
