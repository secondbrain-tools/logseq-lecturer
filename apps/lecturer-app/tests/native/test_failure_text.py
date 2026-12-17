"""Failure sentences for the status line (resolve-main-window-critique, task 3.1; critique 2, N10 and N11)."""
from app.logseq.native import NativeDataError
from app.ui.failure_text import describe, failure


def test_a_native_code_becomes_its_catalogue_sentence():
    assert describe(NativeDataError('GENERATION_CANCELLED')) == 'Generation was cancelled. Generate again when ready.'


def test_codes_without_a_catalogue_entry_have_their_own_sentence():
    assert describe(NativeDataError('PRESENTATION_UNAVAILABLE')) == \
        'No generated slides were found. Use Generate and Present.'
    # The Auto-generator raises plain ValueErrors whose message is a code.
    assert describe(ValueError('NO_NATIVE_PUBLICATIONS_SELECTED')) == 'Select at least one Lecture first.'


def test_an_unknown_code_does_not_reach_the_status_line():
    text = describe(NativeDataError('SOMETHING_NEW'))
    assert 'SOMETHING_NEW' not in text
    assert text == 'See the Log for technical details.'


def test_typst_failures_point_to_the_log():
    class TypstError(Exception):
        pass

    try:
        try:
            raise TypstError('error: unknown variable: foo')
        except TypstError as inner:
            raise RuntimeError('render failed') from inner
    except RuntimeError as outer:
        error = outer
    assert describe(error) == 'Typst could not compile the PDF. The Log shows its message.'
    assert describe(RuntimeError('typst exited with status 1')) == \
        'Typst could not compile the PDF. The Log shows its message.'


def test_file_system_failures_name_what_to_do():
    assert describe(PermissionError(13, 'Permission denied', '/srv/out')) == \
        'The output folder cannot be written. Choose another Output folder or check its permissions.'
    assert describe(FileNotFoundError(2, 'No such file or directory', '/srv/out/x.pdf')) == \
        'A file or folder was not found: /srv/out/x.pdf.'


def test_other_messages_keep_their_first_line():
    assert describe(RuntimeError('port busy\nTraceback …')) == 'port busy. Details are in the Log.'
    assert describe(RuntimeError()) == 'See the Log for technical details.'


def test_failure_names_the_action():
    assert failure('Preview', RuntimeError('port busy')) == 'Preview failed: port busy. Details are in the Log.'
    assert failure('Present', NativeDataError('PRESENTATION_UNAVAILABLE')) == \
        'Present failed. No generated slides were found. Use Generate and Present.'
