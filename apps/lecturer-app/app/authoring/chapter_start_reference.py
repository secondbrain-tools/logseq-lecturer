"""Graph-only Chapter-start eligibility, paired with the Authoring evaluator."""
from .presentation_lists import PRESENTATION_LISTS
from .visibility import visible_in_target

NO, MAYBE, YES = range(3)
LISTS = PRESENTATION_LISTS['both']


def truth(value):
    return MAYBE if value == 'unknown' else YES if value else NO


def permits(value):
    return MAYBE if value == 'unknown' else truth(
        value is None or value == 'both' or visible_in_target(value, 'presentation')
    )


def includes(mode, name):
    return MAYBE if mode == 'unknown' else truth(name in PRESENTATION_LISTS.get(mode, ()))


def chapter_mode(local, *defaults):
    # Retired chapter overview values take no part in presence (refine-content-ribbons).
    if local.get('chapter_start_mode') is not None:
        return local['chapter_start_mode']
    return next((value for value in defaults if value is not None), None)


def chapter_start_positions(root, nodes, profile):
    fields = root['fields']
    outputs = fields.get('outputs')
    enabled = MAYBE if outputs == 'unknown' else truth(outputs is None or 'presentation' in outputs)
    context = {root['uuid']: (min(enabled, permits(fields.get('visibility'))), False, None, 'publication', YES, None)}
    chapters = {}
    conditions = {}
    for node in nodes:
        parent_visible, in_note, owner, structure, parent_within_chapter, previous = context[node['parent']]
        uuid, kind, local = node['uuid'], node['kind'], node['fields']
        in_note = in_note or kind == 'output-note'
        loose = kind == 'block' and not node.get('tagged') and not in_note and structure in ('publication', 'chapter')
        removed = loose or kind in ('block-background', 'slide-background', 'logo')
        local_visibility = min(permits(local.get('visibility')),
                               permits(local.get('contents_outputs')) if kind == 'contents' else YES,
                               NO if in_note or removed else YES)
        visible = min(parent_visible, local_visibility)
        # Compare descendant eligibility conditional on Chapter visibility. The
        # last uncertain ancestor stands for all uncertain inputs in its path.
        within_chapter = min(parent_within_chapter, local_visibility)
        condition = previous
        if local_visibility == MAYBE:
            condition = uuid
            conditions[condition] = previous
        placement = local.get('presentation_contents_mode')
        if kind in ('chapter', 'slide'):
            structure = kind
        elif kind == 'contents' and placement is not None:
            structure = 'slide'
        new_chapter = kind == 'chapter'
        if new_chapter:
            owner = uuid
            chapters[owner] = (local, visible, [], [NO, NO], [set(), set()])
        context[uuid] = (visible, in_note, owner, structure,
                         YES if new_chapter else within_chapter, None if new_chapter else condition)
        if owner is None or within_chapter == NO:
            continue
        _, _, members, suppression, matching = chapters[owner]
        if kind == 'slide':
            included = local.get('include_in_toc', True)
            members.append((condition, (within_chapter, min(within_chapter, truth(included)))))
        if kind == 'contents':
            scope = local.get('contents_scope')
            valid_depth = MAYBE if local.get('presentation_contents_depth') == 'unknown' else YES
            if placement is None:
                supplied = (NO, min(MAYBE if scope == 'unknown' else truth(scope == 'chapter'), valid_depth))
            else:
                supplied = (includes(placement, name) for name in LISTS)
            for i, value in enumerate(supplied):
                suppression[i] = max(suppression[i], min(within_chapter, value))
                if value == YES:
                    matching[i].add(condition)

    def suppressed(condition, matching):
        while condition not in matching:
            if condition is None:
                return False
            condition = conditions[condition]
        return True

    result = {}
    for uuid, (local, visible, members, suppression, matching) in chapters.items():
        mode = chapter_mode(local, fields.get('chapter_start_mode'), profile.get('chapter_start_mode'))
        remaining = NO
        for i, name in enumerate(LISTS):
            membership = max((eligible[i] for condition, eligible in members
                              if not suppressed(condition, matching[i])), default=NO)
            remaining = max(remaining, min(visible, includes(mode, name), membership, YES - suppression[i]))
        if remaining == MAYBE:
            if mode == 'unknown':
                reason = 'Chapter-start mode or Design profile'
            elif visible == MAYBE:
                reason = 'Lecture outputs or Chapter Visibility'
            else:
                reason = 'Slide eligibility or placed Contents'
            result[uuid] = {'state': 'unresolved', 'reason': reason}
        else:
            result[uuid] = {'state': 'established' if remaining == YES else 'absent'}
    return result
