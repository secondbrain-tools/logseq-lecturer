"""V10: outputs collect performs the former collect retention, with a dry run."""
import os
import time

import pytest

from app.artifacts.publisher import writable_tree_remove
from cli_fixture import run_json, write_settings
from test_generation_publisher import IDENTITY, begin, commit, publisher


@pytest.fixture(autouse=True)
def cleanup(tmp_path):
    yield
    writable_tree_remove(tmp_path / 'artifacts')


def history(tmp_path, count):
    p = publisher(tmp_path)
    generations = [commit(p) for _ in range(count)]
    old = time.time() - 7200
    for generation in generations:
        os.utime(generation.directory, (old, old))
    return p, generations


def settings(tmp_path):
    return write_settings(tmp_path, f'artifact-root: {tmp_path / "artifacts"}\n')


def test_keeps_the_three_most_recent_generations(tmp_path):
    p, generations = history(tmp_path, 6)
    code, data, _ = run_json('outputs', 'collect', config=settings(tmp_path))
    assert code == 0 and data['result']['status'] == 'collected'
    removed = set(data['result']['generations'])
    assert removed == {g.manifest['generationId'] for g in generations[:3]}
    assert all(p.generation(IDENTITY, g.manifest['generationId']) for g in generations[3:])
    assert p.current(IDENTITY).directory == generations[-1].directory


def test_dry_run_reports_and_removes_nothing(tmp_path):
    p, generations = history(tmp_path, 5)
    code, data, _ = run_json('outputs', 'collect', '--dry-run', '--keep', '1', config=settings(tmp_path))
    assert code == 0 and data['result']['dryRun'] and len(data['result']['generations']) == 4
    assert all(g.directory.exists() for g in generations)
    assert all(p.generation(IDENTITY, g.manifest['generationId']) for g in generations)


def test_a_running_job_makes_collection_busy(tmp_path):
    p, generations = history(tmp_path, 4)
    job = begin(p)
    code, data, _ = run_json('outputs', 'collect', config=settings(tmp_path))
    p.cancel(job)
    assert code == 1 and data['result']['status'] == 'busy'
    assert all(g.directory.exists() for g in generations)


def test_outputs_list_and_show_report_the_artifacts_tab_entries(tmp_path):
    from app.artifacts.models import ArtifactStore
    p, generations = history(tmp_path, 2)
    path = settings(tmp_path)
    expected = sorted(ArtifactStore(str(tmp_path / 'artifacts')).load(), key=lambda e: e.created_at or '', reverse=True)
    code, data, _ = run_json('outputs', 'list', '--artifact-root', str(tmp_path / 'artifacts'), config=path)
    assert code == 0
    assert [e['key'] for e in data['result']['entries']] == [e.identity.key for e in expected] != []
    key = data['result']['entries'][0]['key']
    code, data, _ = run_json('outputs', 'show', key, '--artifact-root', str(tmp_path / 'artifacts'), config=path)
    assert code == 0 and data['result']['key'] == key and data['result']['entrypoints']
