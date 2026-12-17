"""Output ownership reads only the Lecturer owner record."""
import json
import pytest
from app.artifacts.locations import OWNER_FILE, claim_directory, read_owner, require_owned
from app.logseq.native import NativeDataError

OWNER = {'kind': 'publication', 'graphUuid': 'g', 'publicationUuid': 'p'}


def folder_with_record(tmp_path, name):
    folder = tmp_path / 'out' / 'lecture'
    folder.mkdir(parents=True)
    (folder / name).write_text(json.dumps(OWNER))
    (folder / 'index.html').write_text('kept')
    return folder


def test_lecturer_record_owns_the_folder(tmp_path):
    folder = folder_with_record(tmp_path, OWNER_FILE)
    assert read_owner(folder) == OWNER
    assert require_owned(tmp_path / 'out', folder, OWNER) == folder
    assert claim_directory(tmp_path / 'out', 'Lecture', OWNER) == folder


@pytest.mark.parametrize('name', ['.other-owner.json', 'owner.json'])
def test_a_record_under_another_name_owns_nothing(tmp_path, name):
    folder = folder_with_record(tmp_path, name)
    assert read_owner(folder) is None
    with pytest.raises(NativeDataError, match='OUTPUT_LOCATION_CONFLICT'):
        require_owned(tmp_path / 'out', folder, OWNER)
    claimed = claim_directory(tmp_path / 'out', 'Lecture', OWNER)
    assert claimed.name == 'lecture_2'
    assert (folder / 'index.html').read_text() == 'kept'
    assert not (folder / OWNER_FILE).exists()
