"""Explicit build location: one Publication installed flat into an operator-chosen directory."""
import hashlib
from uuid import uuid4
from pathlib import Path

import pytest

from app.artifacts.current_build import BuildUpdateIncomplete, ExplicitBuildWriter, EXPLICIT_METADATA
from app.artifacts.direct import DirectPublisher
from app.artifacts.lifecycle import OutputLifecycle
from app.artifacts.locations import OWNER_FILE
from app.artifacts.publisher import GenerationPublisher, sha, writable_tree_remove
from app.logseq.native import NativeDataError, PublicationIdentity
from test_generation_publisher import EPOCH, FP, IDENTITY, begin

OTHER = PublicationIdentity(IDENTITY.graph_uuid, '028039df-764b-4996-8415-287780381a84')


def renderer(text, *, fail=False):
    def build(stage, target):
        if target == 'presentation':
            deps = [stage.write('presentation/index.html', b'<html>' + text + b'</html>'),
                    stage.write('presentation/resources/style.css', b'body{}')]
            entry = 'presentation/index.html'
        else:
            if fail:
                raise RuntimeError('Typst failed')
            deps = [stage.write('document/main.pdf', b'%PDF-1.7\n' + text + b'\n%%EOF')]
            entry = 'document/main.pdf'
        return stage.built_target(target, entry, deps, [{'kind': 'node', 'identity': IDENTITY.key, 'sha256': FP}],
                                  sha(text))
    return build


@pytest.fixture
def site(tmp_path):
    root = tmp_path / 'artifacts'
    directory = tmp_path / 'site'

    def publish(text=b'one', *, requested=('presentation', 'document'), fail=False, identity=IDENTITY):
        writer = ExplicitBuildWriter(directory, root)
        publisher = GenerationPublisher(root, session_validator=lambda *_: True, build_writer=writer)
        writer.claim(identity)
        job = begin(publisher, enabled=('presentation', 'document'), requested=requested) if identity == IDENTITY \
            else publisher.begin(identity, session_epoch=EPOCH, snapshot_id=str(uuid4()), snapshot_fingerprint=FP,
                                 config_fingerprint=FP, enabled=('presentation',), requested=('presentation',))
        lifecycle = OutputLifecycle(publisher, publication=DirectPublisher(publisher, lambda: None))
        return lifecycle.publish(job, desired_fingerprints={t: sha(text) for t in ('presentation', 'document')},
                                 display_title='Intro to Graphs',
                                 renderers={t: renderer(text, fail=fail) for t in requested})
    yield directory, publish
    writable_tree_remove(root)


def digest(directory):
    return {path.relative_to(directory).as_posix(): hashlib.sha256(path.read_bytes()).hexdigest()
            for path in sorted(directory.rglob('*')) if path.is_file()}


def test_installs_the_presentation_at_the_top_and_the_pdf_beside_it(site):
    directory, publish = site
    output = publish()
    assert (directory / 'index.html').read_bytes() == b'<html>one</html>'
    assert (directory / 'resources/style.css').is_file()
    assert (directory / 'Intro to Graphs.pdf').read_bytes().startswith(b'%PDF')
    assert (directory / OWNER_FILE).is_file() and (directory / EXPLICIT_METADATA).is_dir()
    assert not (directory / 'presentation').exists() and not (directory / 'document').exists()
    assert not (directory / 'builds').exists() and not (directory.parent / 'builds').exists()
    assert output.build.directory == directory
    assert output.build.entrypoints == {'presentation': (directory / 'index.html').as_posix(),
                                        'document': (directory / 'Intro to Graphs.pdf').as_posix()}


def test_updates_in_place_and_keeps_unrelated_files(site):
    directory, publish = site
    publish()
    (directory / 'CNAME').write_text('slides.example.org')
    css = (directory / 'resources/style.css').stat()
    second = publish(b'two')
    assert (directory / 'index.html').read_bytes() == b'<html>two</html>'
    assert (directory / 'CNAME').read_text() == 'slides.example.org'
    assert (directory / 'resources/style.css').stat().st_ino == css.st_ino
    assert second.pointer['revision'] > 1


def test_the_installed_build_reads_back_and_validates(site):
    directory, publish = site
    publish()
    writer = ExplicitBuildWriter(directory, directory.parent / 'artifacts')
    publisher = GenerationPublisher(directory.parent / 'artifacts', build_writer=writer)
    output = publisher.published(IDENTITY)
    assert output.build.entrypoints['presentation'] == str(directory / 'index.html')


@pytest.mark.parametrize('content', ['owned-by-other', 'unowned-file'])
def test_refuses_a_foreign_or_unowned_non_empty_directory_unchanged(site, content):
    directory, publish = site
    if content == 'owned-by-other':
        publish(identity=OTHER)
    else:
        directory.mkdir()
        (directory / 'notes.txt').write_text('keep')
    before = digest(directory)
    with pytest.raises(NativeDataError) as error:
        publish()
    assert error.value.code == 'BUILD_DESTINATION_CONFLICT'
    assert digest(directory) == before


def test_a_failed_pdf_keeps_the_previous_build(site):
    directory, publish = site
    publish()
    before = digest(directory)
    with pytest.raises(RuntimeError):
        publish(b'two', fail=True)
    assert digest(directory) == before


def test_an_interrupted_install_is_rolled_back(site, monkeypatch):
    directory, publish = site
    publish()
    before = {name: value for name, value in digest(directory).items() if not name.startswith(EXPLICIT_METADATA)}
    import app.artifacts.current_build as builds
    original = builds._PreparedBuild._write_state

    def interrupt(self, files, directories, *, pending):
        if not pending:
            raise OSError('disk full')
        return original(self, files, directories, pending=pending)
    monkeypatch.setattr(builds._PreparedBuild, '_write_state', interrupt)
    with pytest.raises(BuildUpdateIncomplete):
        publish(b'two')
    after = {name: value for name, value in digest(directory).items() if not name.startswith(EXPLICIT_METADATA)}
    assert after == before


def test_history_mode_is_rejected_before_any_write(tmp_path):
    from app.native_processor import NativeProcessor

    class Repository:
        gateway = None
    with pytest.raises(NativeDataError) as error:
        NativeProcessor(Repository(), tmp_path / 'artifacts', template_roots=[],
                        config={'export': {'keep-generations': True}}, explicit_directory=tmp_path / 'site')
    assert error.value.code == 'EXPLICIT_LOCATION_WITH_HISTORY'
    assert not (tmp_path / 'site').exists() and not (tmp_path / 'artifacts').exists()
