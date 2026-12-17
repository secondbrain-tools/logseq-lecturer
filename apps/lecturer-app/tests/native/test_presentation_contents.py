"""Chapter-start and placed contents through the canonical target-planning entry point."""

import pytest

from app.authoring.generated import prepare_generated
from app.logseq.native import NativeDataError
from app.renderer.presentation import PresentationRenderer
from html_fixture import node, plan, uuid


def prepared(chapters, mode='both', target='presentation', **settings):
    return prepare_generated(plan(chapters, target=target, root_fields={
        'chapter_start_mode': mode, **settings,
    }))


def section_kinds(record):
    return [section['kind'] for section in record['sections']]

def test_headings_are_independent_and_preserve_entries():
    chapters = [
        node('intro', 'chapter', 'Introduction', {'chapter_start_chapter_contents_heading': 'In Introduction'},
             [node('intro-slide', 'slide', 'Opening')]),
        node('methods', 'chapter', 'Methods', children=[
            node('method-slide', 'slide', 'Method', children=[
                node('placed', 'contents', fields={'presentation_contents_mode': 'both',
                     'presentation_contents_roadmap_heading': 'A "quoted" <outline>'}),
            ]),
        ]),
    ]
    deck = prepared(chapters, chapter_start_roadmap_heading='Roadmap',
                    chapter_start_chapter_contents_heading='In this Chapter')
    automatic = deck.generated['automatic_contents'][uuid('intro')]['sections']
    placed = deck.generated['contents'][uuid('placed')]['sections']
    assert [section['heading'] for section in automatic] == ['Roadmap', 'In Introduction']
    assert [section['heading'] for section in placed] == ['A "quoted" <outline>', 'In this Chapter']
    assert [entry['title'] for entry in placed[0]['entries']] == ['Introduction', 'Methods']
    assert placed[0]['entries'][1]['anchor'] == deck.canonical_occurrences[uuid('method-slide')]
    html = PresentationRenderer().render(deck, interactive=False).html
    assert 'aria-label="A &quot;quoted&quot; &lt;outline&gt;"' in html
    assert '<h2>A &quot;quoted&quot; &lt;outline&gt;</h2>' in html


def test_occurrences_and_membership_are_independent_of_titles_and_slide_inclusion():
    chapters = [
        node('intro', 'chapter', 'Introduction', children=[
            node('first', 'slide', 'Excluded destination', {'include_in_toc': False}),
            node('intro-body', 'slide', 'Introduction body'),
        ]),
        node('methods', 'chapter', 'Practice', children=[node('methods-body', 'slide', 'Methods')]),
        node('empty', 'chapter', 'Empty'),
        node('hidden', 'chapter', 'Private', {'visibility': 'document'}, [node('invisible', 'slide')]),
        node('results', 'chapter', 'Practice', children=[node('results-body', 'slide', 'Results')]),
    ]
    deck = prepared(chapters)
    auto = deck.generated['automatic_contents']
    assert set(auto) == {uuid('intro'), uuid('methods'), uuid('results')}
    roadmap, chapter_contents = auto[uuid('results')]['sections']
    assert [entry['title'] for entry in roadmap['entries']] == ['Introduction', 'Practice', 'Practice']
    assert [entry['highlight'] for entry in roadmap['entries']] == [False, False, True]
    assert [entry['anchor'] for entry in roadmap['entries']] == [
        deck.canonical_occurrences[uuid(key)] for key in ('first', 'methods-body', 'results-body')
    ]
    assert chapter_contents['entries'][0]['title'] == 'Results'
    assert [entry['title'] for entry in auto[uuid('intro')]['sections'][1]['entries']] == ['Introduction body']
    assert prepared(chapters, mode='roadmap').generated['automatic_contents'][uuid('results')]['anchor'] == auto[uuid('results')]['anchor']


@pytest.mark.parametrize(('local', 'root_mode', 'expected'), [
    ({}, 'roadmap', ['roadmap']),
    # Retired chapter overview values no longer exclude an inherited mode.
    ({'chapter_contents': False}, 'both', ['roadmap', 'chapter-contents']),
    ({'chapter_contents_outputs': 'document'}, 'both', ['roadmap', 'chapter-contents']),
    ({'chapter_contents': False, 'chapter_start_mode': 'roadmap'}, 'both', ['roadmap']),
    ({'chapter_start_mode': 'off'}, 'roadmap', []),
    ({}, 'off', []),
    ({'chapter_start_mode': 'chapter-contents'}, 'off', ['chapter-contents']),
])
def test_automatic_precedence(local, root_mode, expected):
    deck = prepared([node('chapter', 'chapter', fields=local, children=[node('body', 'slide')])], root_mode)
    auto = deck.generated['automatic_contents'].get(uuid('chapter'))
    assert (section_kinds(auto) if auto else []) == expected
    assert uuid('body') in deck.canonical_occurrences


@pytest.mark.parametrize(('placement', 'expected_auto'), [
    ('roadmap', ['chapter-contents']),
    ('chapter-contents', ['roadmap']),
    ('both', []),
    ('off', ['roadmap', 'chapter-contents']),
    (None, ['roadmap']),
])
def test_visible_matching_list_suppresses_only_that_automatic_list(placement, expected_auto):
    fields = {'contents_scope': 'chapter', 'contents_outputs': 'presentation'}
    if placement is not None:
        fields['presentation_contents_mode'] = placement
    chapters = [node('chapter', 'chapter', children=[node('body', 'slide', children=[
        node('container', 'block', children=[node('placed', 'contents', fields=fields)]),
        node('notes', 'output-note', children=[
            node('only-in-notes', 'contents', fields={'presentation_contents_mode': 'both'}),
        ]),
    ])])]
    deck = prepared(chapters)
    automatic = deck.generated['automatic_contents'].get(uuid('chapter'))
    assert (section_kinds(automatic) if automatic else []) == expected_auto
    assert uuid('placed') in deck.generated['contents']
    document = prepared(chapters, target='document')
    assert uuid('chapter') not in document.generated['automatic_contents']
    assert uuid('placed') not in document.generated['contents']


def test_filtered_and_empty_positions_do_not_suppress_a_list():
    chapters = [node('chapter', 'chapter', children=[
        node('visible', 'slide', fields={'include_in_toc': False}, children=[
            node('empty', 'contents', fields={
                'presentation_contents_mode': 'chapter-contents',
            }),
        ]),
        node('pdf', 'slide', fields={'visibility': 'document'}, children=[
            node('filtered', 'contents', fields={'presentation_contents_mode': 'roadmap'}),
        ]),
    ])]
    deck = prepared(chapters)
    auto = deck.generated['automatic_contents'][uuid('chapter')]
    assert section_kinds(auto) == ['roadmap']
    assert not deck.generated['contents'][uuid('empty')]['sections']
    assert uuid('filtered') not in deck.generated['contents']
    assert not prepared(chapters, 'chapter-contents').generated['automatic_contents']


def test_retired_chapter_overview_generates_no_chapter_local_list_and_placed_contents_remain():
    # Show contents Yes for both outputs without a Chapter-start slide mode
    # (refine-content-ribbons): neither output gains a chapter-local list.
    chapters = [node('chapter', 'chapter', 'Methods', children=[
        node('body', 'slide', 'Method', children=[
            node('placed', 'contents', fields={'contents_scope': 'chapter', 'contents_outputs': 'both'}),
        ]),
        node('second', 'slide', 'Results'),
    ])]
    overview = {'chapter_contents': True, 'chapter_contents_outputs': 'both', 'chapter_contents_depth': 2,
                'chapter_contents_image': '../assets/overview.png'}
    for target in ('presentation', 'document'):
        with_overview = prepare_generated(plan(chapters, target=target, root_fields=overview))
        without = prepare_generated(plan(chapters, target=target))
        automatic = with_overview.generated['automatic_contents']
        assert uuid('chapter') not in automatic
        assert not any(record['scope'] == 'chapter' for record in automatic.values() if 'scope' in record)
        assert with_overview.generated == without.generated
        placed = with_overview.generated['contents'][uuid('placed')]
        assert [entry['title'] for entry in placed['entries']] == ['Method', 'Results']
    html = PresentationRenderer().render(prepare_generated(plan(chapters, root_fields=overview)), interactive=False).html
    assert 'automatic-chapter-contents' not in html and 'overview.png' not in html
    assert html.count('Results') >= 2


def test_publication_placement_scope_and_off_preserve_authored_children_and_notes():
    chapter = node('chapter', 'chapter', children=[node('slide', 'slide', children=[
        node('off', 'contents', fields={'presentation_contents_mode': 'off'}, children=[
            node('authored', text='RETAINED BODY'),
            node('note', 'output-note', 'RETAINED NOTE'),
        ]),
    ])])
    opening = node('opening', 'contents', fields={'presentation_contents_mode': 'roadmap'})
    empty = node('empty', 'contents', fields={'presentation_contents_mode': 'off'})
    deck = prepared([opening, empty, chapter])
    opening_record = deck.generated['contents'][uuid('opening')]
    assert not opening_record['sections'][0]['entries'][0]['highlight']
    rendered = PresentationRenderer().render(deck).html
    assert 'RETAINED BODY' in rendered and 'RETAINED NOTE' in rendered
    assert f'id="{deck.canonical_occurrences[uuid("off")]}"' in rendered
    assert f'id="{deck.canonical_occurrences[uuid("empty")]}"' not in rendered
    assert rendered.count('class="pub-slide pub-generated-slide pub-slide-standard" data-slide-type="standard"') == 2
    with pytest.raises(NativeDataError, match='PRESENTATION_CONTENTS_CHAPTER_REQUIRED') as error:
        prepared([node('invalid', 'contents', fields={'presentation_contents_mode': 'both'}), chapter])
    assert error.value.source_uuid == uuid('invalid')

@pytest.mark.parametrize(('placement', 'placement_visibility', 'include_slide', 'expected'), [
    ('roadmap', 'show', True, True),
    ('both', 'show', True, False),
    ('both', 'document', True, True),
    ('chapter-contents', 'show', False, True),
    ('off', 'show', True, True),
])
def test_graph_references_match_planned_openings(placement, placement_visibility, include_slide, expected):
    from app.authoring.slide_reference import publication_references

    contents = {'presentation_contents_mode': placement, 'visibility': placement_visibility}
    slide = {'include_in_toc': include_slide}
    deck = prepared([node('chapter', 'chapter', children=[
        node('body', 'slide', fields=slide, children=[node('placed', 'contents', fields=contents)])
    ])])
    result = publication_references({'uuid': 'root', 'fields': {'chapter_start_mode': 'both'}}, [
        {'uuid': 'chapter', 'parent': 'root', 'path': ('a',), 'kind': 'chapter', 'fields': {}},
        {'uuid': 'body', 'parent': 'chapter', 'path': ('a', 'a'), 'kind': 'slide', 'fields': slide},
        {'uuid': 'placed', 'parent': 'body', 'path': ('a', 'a', 'a'), 'kind': 'contents', 'fields': contents},
    ])
    assert (uuid('chapter') in deck.generated['automatic_contents']) is expected
    assert (result['chapters']['chapter']['state'] == 'established') is expected
    assert result['slides'] == {'body': 2 if expected else 1}
