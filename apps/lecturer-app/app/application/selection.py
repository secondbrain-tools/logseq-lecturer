"""Select presentations: listings, parent-page grouping and Lecture references.

The functions work on a refreshed ``NativeSelection`` (the desktop picker's data) so that the
desktop picker and the command line offer the same Lectures.
"""
import re
from dataclasses import dataclass
from uuid import UUID

from app.logseq.presentation_selection import group_presentations

TYPES = ('presentation', 'document', 'all')


class ReferenceNotResolved(LookupError):
    """A Lecture reference that does not resolve to exactly one Lecture."""

    def __init__(self, code, reference, candidates=()):
        super().__init__(code)
        self.code = code
        self.reference = reference
        self.candidates = tuple(candidates)

    def __str__(self):
        if self.code == 'PUBLICATION_AMBIGUOUS':
            return f'“{self.reference}” matches {len(self.candidates)} Lectures; name one by its key or parent path.'
        if self.code == 'SELECTION_GRAPH_MISMATCH':
            return f'“{self.reference}” belongs to another graph than the open one.'
        if self.code == 'PARENT_NOT_FOUND':
            return f'No parent page “{self.reference}” contains a Lecture of this type.'
        if self.code == 'PARENT_AMBIGUOUS':
            return f'“{self.reference}” names {len(self.candidates)} different parent pages.'
        if self.code == 'GROUP_NOT_FOUND':
            return f'No Lecture Group is named “{self.reference}”.'
        if self.code == 'GROUP_AMBIGUOUS':
            return f'“{self.reference}” names {len(self.candidates)} Lecture Groups.'
        return f'No Lecture matches “{self.reference}”.'


@dataclass(frozen=True)
class PublicationRow:
    key: str
    title: str
    label: str
    outputs: tuple
    parent_path: tuple | None  # page titles from the top; None when the ancestry is unresolved
    hierarchy_error: str | None = None

    def data(self):
        return {'key': self.key, 'title': self.title, 'label': self.label, 'outputs': list(self.outputs),
                'parentPath': None if self.parent_path is None else list(self.parent_path),
                **({'hierarchyError': self.hierarchy_error} if self.hierarchy_error else {})}


def normalize(text):
    """Case-insensitive comparison after collapsing whitespace."""
    return ' '.join(str(text or '').split()).casefold()


def _matches_type(option, publication_type):
    return publication_type in (None, 'all') or publication_type in option.outputs


def _row(option):
    path = None if option.page_ancestry is None else tuple(title or '(untitled page)' for _, title in option.page_ancestry)
    return PublicationRow(option.identity.key, option.title or '(untitled)', option.label, tuple(option.outputs), path,
                          option.hierarchy_error)


def list_publications(selection, publication_type='all', search=''):
    """Eligible Lectures of ``publication_type`` whose label contains ``search``, in picker order."""
    search = search.casefold()
    return [_row(option) for key in selection.publications(None if publication_type == 'all' else publication_type)
            if _matches_type(option := selection.options[key], publication_type)
            and (not search or search in option.label.casefold())]


def group_by_parent(selection, publication_type='presentation', search=''):
    """The desktop **Group by parent page** tree: ``{uuid: PresentationGroup}``."""
    keys = selection.publications(None if publication_type == 'all' else publication_type)
    options = (selection.options[key] for key in keys)
    return group_presentations(((o.identity.key, o.label, o.page_ancestry) for o in options), search)


def tree_data(groups, selection):
    """Plain data of a ``group_by_parent`` tree."""
    def node(uuid, group):
        return {'page': uuid, 'title': group.label,
                'publications': [_row(selection.options[key]).data() for key in group.publications],
                'groups': [node(child_uuid, child) for child_uuid, child in group.groups.items()]}
    return [node(uuid, group) for uuid, group in groups.items()]


def list_groups(selection):
    """Curated Lecture Groups with their member Lectures in native order."""
    result = []
    for key, option in selection.groups.items():
        members = selection.publications(group_keys=[key])
        result.append({'key': key, 'title': option.title or option.label, 'label': option.label,
                       'members': [_row(selection.options[member]).data() if member in selection.options
                                   else {'key': member} for member in members]})
    return result


def _uuid(text):
    try:
        return str(UUID(text))
    except (ValueError, AttributeError, TypeError):
        return None


def resolve_reference(selection, reference, publication_type='all'):
    """The key of the one eligible Lecture that ``reference`` names; ``ReferenceNotResolved`` otherwise.

    A reference is a key ``graph/publication``, a Lecture UUID, a title, or a title qualified
    by parent-page titles separated by ``/``. Matching never uses prefixes or similarity.
    """
    text = str(reference).strip()
    options = {key: selection.options[key] for key in selection.options
               if _matches_type(selection.options[key], publication_type)}
    parts = text.split('/')
    if len(parts) == 2 and _uuid(parts[0]) and _uuid(parts[1]):
        graph, publication = _uuid(parts[0]), _uuid(parts[1])
        if graph != selection.session.graph_uuid:
            raise ReferenceNotResolved('SELECTION_GRAPH_MISMATCH', reference)
        key = graph + '/' + publication
        if key not in options:
            raise ReferenceNotResolved('PUBLICATION_NOT_FOUND', reference)
        return key
    if _uuid(text):
        found = [key for key, option in options.items() if option.identity.publication_uuid == _uuid(text)]
        if not found:
            foreign = [key for key in selection.options if key.endswith('/' + _uuid(text))]
            raise ReferenceNotResolved('PUBLICATION_NOT_FOUND', reference) if not foreign else \
                ReferenceNotResolved('SELECTION_GRAPH_MISMATCH', reference)
        return found[0]
    wanted = normalize(text)
    found = [key for key, option in options.items() if normalize(option.title) == wanted]
    if not found and '/' in text:
        *qualifiers, title = [normalize(part) for part in parts]
        found = [key for key, option in options.items()
                 if normalize(option.title) == title and option.page_ancestry is not None
                 and len(option.page_ancestry) >= len(qualifiers)
                 and [normalize(name) for _, name in option.page_ancestry[len(option.page_ancestry) - len(qualifiers):]]
                 == qualifiers]
    if len(found) == 1:
        return found[0]
    if not found:
        raise ReferenceNotResolved('PUBLICATION_NOT_FOUND', reference)
    raise ReferenceNotResolved('PUBLICATION_AMBIGUOUS', reference, [_row(options[key]) for key in found])


def resolve_references(selection, references, publication_type='all'):
    keys = []
    for reference in references:
        key = resolve_reference(selection, reference, publication_type)
        if key not in keys:
            keys.append(key)
    return keys


def keys_for_parent(selection, path, publication_type='presentation'):
    """Keys of the Lectures in the parent-page branch ``path`` (titles separated by ``/``).

    The branch follows the desktop grouping, including **Ungrouped**; Lectures in nested
    pages below the branch are included. Distinct pages with the same title path are ambiguous.
    """
    wanted = [normalize(part) for part in re.split(r'\s*/\s*', str(path).strip()) if part.strip()]
    if not wanted:
        raise ReferenceNotResolved('PARENT_NOT_FOUND', path)
    found = []

    def collect(group):
        keys = list(group.publications)
        for child in group.groups.values():
            keys.extend(collect(child))
        return keys

    def visit(groups, depth, trail):
        for uuid, group in groups.items():
            if normalize(group.label) != wanted[depth]:
                continue
            if depth + 1 == len(wanted):
                found.append((trail + (uuid,), collect(group)))
            else:
                visit(group.groups, depth + 1, trail + (uuid,))

    visit(group_by_parent(selection, publication_type), 0, ())
    if not found:
        raise ReferenceNotResolved('PARENT_NOT_FOUND', path)
    if len(found) > 1:
        raise ReferenceNotResolved('PARENT_AMBIGUOUS', path, [trail for trail, _ in found])
    return found[0][1]


def group_keys(selection, name):
    """The key of the curated Lecture Group ``name`` (key, UUID or title)."""
    text = str(name).strip()
    if text in selection.groups:
        return text
    wanted = normalize(text)
    found = [key for key, option in selection.groups.items()
             if normalize(option.title or option.label) == wanted or key.endswith('/' + text)]
    if len(found) == 1:
        return found[0]
    raise ReferenceNotResolved('GROUP_NOT_FOUND' if not found else 'GROUP_AMBIGUOUS', name, found)
