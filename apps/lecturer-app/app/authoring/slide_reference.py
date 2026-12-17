"""Lecture Slide references in native outline order."""
from .chapter_start_reference import chapter_start_positions


def format_slide_reference(number:int)->str:
    return 'S'+str(number)


def publication_references(root, nodes, profile=None):
    """Return one sequence, or None if the native order is incomplete or ambiguous."""
    if any(not node['uuid'] or not node['path'] or
           any(not isinstance(key, str) or not key for key in node['path']) for node in nodes):
        return None
    ordered = sorted(nodes, key=lambda node: node['path'])
    seen = {root['uuid']: ()}
    previous = ()
    for node in ordered:
        path = tuple(node['path'])
        uuid = node['uuid']
        if uuid in seen or seen.get(node['parent']) != path[:-1] or path == previous:
            return None
        seen[uuid] = path
        previous = path
    chapters = chapter_start_positions(root, ordered, profile or {})
    slides = {}
    first_slide = None
    position = 0
    for node in ordered:
        uuid = node['uuid']
        if uuid in chapters and chapters[uuid]['state'] == 'established':
            position += 1
            chapters[uuid]['reference'] = position
        if node['kind'] == 'slide':
            if first_slide is None:
                first_slide = uuid
            position += 1
            slides[uuid] = position
    return {'slides': slides, 'chapters': chapters, 'firstSlide': first_slide}
