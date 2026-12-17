"""A failed generate carries readable problems next to raw diagnostics (ported from the former export)."""
from cli_fixture import connected, identity, run, run_json, selection, write_settings
from test_cli_generate import Recorder


def test_failed_generate_prints_described_problems(tmp_path):
    graph = selection([('Broken', ('presentation',), ('Courses',))])
    with connected(graph, Recorder(failing={identity('Broken').publication_uuid})):
        code, data, _ = run_json('generate', 'Broken', config=write_settings(tmp_path))
        text_code, text, _ = run('generate', 'Broken', config=write_settings(tmp_path))
    assert code == 1 and text_code == 1
    [item] = data['result']['publications']
    assert item['code'] == 'EXPORT_FAILED' and item['status'] == 'failed'
    assert item['diagnostics']['diagnostics'][0]['location']['slide'] == [6, 'Components']
    [problem] = data['problems']
    assert problem['summary'] == 'Content is outside a slide.'
    assert problem['location'] == 'Lecture "Broken" › Chapter 2 "Architecture" › after Slide S6 "Components" › "Loose paragraph"'
    assert problem['technical']['code'] == 'PRESENTATION_SLIDE_REQUIRED'
    assert 'Error: Content is outside a slide. [Presentation] — Lecture "Broken"' in text
