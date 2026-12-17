"""Presentations arranged by native page identity, independent of the picker."""
from dataclasses import dataclass, field
from typing import Iterable


@dataclass
class PresentationGroup:
    label: str
    groups: dict[str, "PresentationGroup"] = field(default_factory=dict)
    publications: list[str] = field(default_factory=list)


def group_presentations(
    options: Iterable[tuple[str, str, tuple[tuple[str, str], ...] | None]],
    search: str = "",
) -> dict[str, PresentationGroup]:
    search = search.casefold()
    root = PresentationGroup("")
    for key, label, path in sorted(options, key=lambda option: (option[1].casefold(), option[0])):
        if search and search not in label.casefold() and not any(
            search in title.casefold() for _, title in (path or ())
        ):
            continue
        if path is None:
            path = (("unresolved", "Unresolved hierarchy"),)
        elif not path:
            path = (("ungrouped", "Ungrouped"),)
        parent = root
        for uuid, title in path:
            parent = parent.groups.setdefault(uuid, PresentationGroup(title or "(untitled page)"))
        parent.publications.append(key)

    def order_groups(group):
        group.groups = dict(sorted(
            group.groups.items(), key=lambda item: (item[1].label.casefold(), item[0])
        ))
        for child in group.groups.values():
            order_groups(child)

    order_groups(root)
    return root.groups
