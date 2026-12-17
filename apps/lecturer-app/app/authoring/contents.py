"""Deterministic automatic and manually placed contents, without graph writes."""
from collections import Counter, defaultdict
from dataclasses import replace
from app.logseq.native import NativeDataError

from .presentation_lists import PRESENTATION_LISTS

LIST_TITLES = {'roadmap': 'Presentation roadmap', 'chapter-contents': 'Chapter contents'}
HEADING_KEYS = {'roadmap': 'roadmapHeading', 'chapter-contents': 'chapterContentsHeading'}


def presentation_sections(mode, chapter, slides_by_chapter, chapters, *, highlight, settings, publication_defaults=None, suppressed=()):
    sections = []
    for kind in PRESENTATION_LISTS[mode]:
        if kind in suppressed:
            continue
        if kind == 'roadmap':
            entries = [
                {'title': owner.source.title, 'anchor': slides_by_chapter[anchor][0].occurrence.anchor,
                 'highlight': highlight and anchor == chapter}
                for anchor, owner in chapters.items() if slides_by_chapter.get(anchor)
            ]
        else:
            entries = [
                {'title': slide.source.title, 'anchor': slide.occurrence.anchor, 'highlight': False}
                for slide in slides_by_chapter.get(chapter, ()) if slide.settings.get('slide.toc', True)
            ]
        if entries:
            field = HEADING_KEYS[kind]
            if publication_defaults is None:
                heading = settings.get('contents.chapterStart.' + field, '').strip()
            else:
                heading = settings.get('contents.presentation.' + field, '').strip()
                heading = heading or publication_defaults.get('contents.chapterStart.' + field, '').strip()
            sections.append({'kind': kind, 'heading': heading or LIST_TITLES[kind], 'entries': entries})
    return sections


def presentation_placement(node, sections, *, automatic):
    settings = node.settings
    if automatic:
        anchor = replace(node.occurrence, generated_step_key='automatic-chapter-contents').anchor
        layout = settings.get('contents.chapterStart.layout', 'side-by-side')
    else:
        anchor = node.occurrence.anchor
        layout = settings.get('contents.presentation.layout', 'side-by-side')
    return {
        'anchor': anchor, 'title': node.source.title if automatic else '',
        'sections': sections, 'automatic': automatic,
        'layout': layout,
    }

def document_heading_numbers(structural, parents, mode):
    if mode == 'none':
        return {}
    chapters = {node.source.source_uuid: index for index, node in enumerate(
        (node for node in structural if node.source.kind == 'chapter'), start=1)}
    sections = Counter()
    numbers = {}
    for node in structural:
        source = node.source.source_uuid
        anchor = node.occurrence.anchor
        if node.source.kind == 'chapter':
            numbers[anchor] = str(chapters[source])
        elif mode == 'sections':
            chapter = parents[source]
            if chapter is not None or not chapters:
                sections[chapter] += 1
                number = sections[chapter]
                numbers[anchor] = f'{chapters[chapter]}.{number}' if chapter is not None else str(number)
    return numbers

def plan_contents(plan):
    if not plan.roots:return plan
    root=plan.roots[0];parents={};structural=[];manual=[]
    presentation = plan.target.value == 'presentation'
    chapters = {}
    slides_by_chapter = defaultdict(list)
    def walk(node,chapter=None,chapter_anchor=None,in_note=False):
        kind = node.source.kind
        anchor = node.occurrence.anchor
        if kind == 'chapter':
            chapter = node.source.source_uuid
            chapter_anchor = anchor
            if presentation and not in_note:
                chapters[anchor] = node
        parents[node.source.source_uuid]=chapter
        if kind in ('chapter','slide'):structural.append(node)
        if presentation and kind == 'slide' and chapter_anchor is not None and not in_note:
            slides_by_chapter[chapter_anchor].append(node)
        if kind == 'contents':manual.append((node, chapter_anchor, in_note))
        for child in node.children:
            walk(child,chapter,chapter_anchor,in_note)
        for note in node.notes:
            walk(note,chapter,chapter_anchor,True)
    walk(root)
    def depth(value,node):
        if type(value) is not int or not 1<=value<=6:raise NativeDataError('CONTENTS_DEPTH_INVALID',node.source.source_uuid)
        return value
    def entries(scope,chapter,maximum,highlight):
        result=[]
        for node in structural:
            kind=node.source.kind
            if kind=='slide' and not node.settings.get('slide.toc',True):continue
            if scope=='chapter' and (parents[node.source.source_uuid]!=chapter or kind=='chapter'):continue
            level=1 if kind=='chapter' or scope=='chapter' or parents[node.source.source_uuid] is None else 2
            if level>maximum:continue
            result.append({'sourceUuid':node.source.source_uuid,'title':node.source.title,'anchor':node.occurrence.anchor,'level':level,'highlight':bool(highlight and parents[node.source.source_uuid]==chapter)})
        return result
    contents={};automatic={};suppression=set()
    placed_lists = defaultdict(set)
    for node, chapter_anchor, in_note in manual:
        mode = node.settings.get('contents.presentation.mode') if presentation else None
        if mode is not None:
            if chapter_anchor is None and mode in ('chapter-contents', 'both'):
                raise NativeDataError('PRESENTATION_CONTENTS_CHAPTER_REQUIRED', node.source.source_uuid)
            sections = presentation_sections(
                mode, chapter_anchor, slides_by_chapter, chapters,
                highlight=node.settings.get('contents.presentation.highlight', True),
                settings=node.settings, publication_defaults=root.settings,
            )
            contents[node.source.source_uuid] = presentation_placement(node, sections, automatic=False)
            if not in_note and chapter_anchor is not None:
                placed_lists[chapter_anchor].update(section['kind'] for section in sections)
            continue
        scope=node.settings.get('contents.scope','publication');chapter=parents[node.source.source_uuid]
        if scope not in ('publication','chapter') or scope=='chapter' and chapter is None:raise NativeDataError('CONTENTS_SCOPE_INVALID',node.source.source_uuid)
        suppression.add((scope,chapter if scope=='chapter' else None))
        maximum=depth(node.settings.get('contents.depth',2 if plan.target.value=='document' else 1),node)
        contents[node.source.source_uuid]={'anchor':node.occurrence.anchor,'title':node.source.title or 'Contents','scope':scope,'entries':entries(scope,chapter,maximum,node.settings.get('contents.highlight',True)),'automatic':False}
        if presentation and scope == 'chapter' and not in_note and contents[node.source.source_uuid]['entries']:
            placed_lists[chapter_anchor].add('chapter-contents')
    def auto(node,key,scope,maximum,highlight):
        chapter=node.source.source_uuid if node.source.kind=='chapter' else None
        anchor=replace(node.occurrence,generated_step_key=key).anchor
        automatic[node.source.source_uuid]={'anchor':anchor,'title':'Contents' if scope=='publication' else node.source.title,'scope':scope,'entries':entries(scope,chapter,depth(maximum,node),highlight),'automatic':True}
    if plan.target.value=='document' and root.settings.get('contents.document.enabled',True) and ('publication',None) not in suppression:
        auto(root,'automatic-main-contents','publication',root.settings.get('contents.document.depth',2),False)
    for node in structural:
        if node.source.kind!='chapter':continue
        settings=node.settings
        anchor = node.occurrence.anchor
        # Only a Chapter-start slide mode generates chapter-start contents. The
        # retired chapter overview values produce no chapter-local list in either
        # output (refine-content-ribbons); placed Contents remain the manual route.
        mode = settings.get('contents.chapterStart.mode') if presentation else None
        if mode is not None and slides_by_chapter.get(anchor):
            sections = presentation_sections(
                mode, anchor, slides_by_chapter, chapters,
                highlight=settings.get('contents.chapterStart.highlight', True),
                settings=settings,
                suppressed=placed_lists.get(anchor, ()),
            )
            if sections:
                automatic[node.source.source_uuid] = presentation_placement(node, sections, automatic=True)
    generated = {**plan.generated, 'contents': contents, 'automatic_contents': automatic}
    if plan.target.value == 'document':
        mode = root.settings.get('document.headingNumbering', 'none')
        numbers = document_heading_numbers(structural, parents, mode)
        if numbers:
            generated['heading_numbers'] = numbers
    return replace(plan,generated=generated)
