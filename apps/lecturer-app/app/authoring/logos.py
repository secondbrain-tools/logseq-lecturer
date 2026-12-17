"""The logo of a Template's slot (neutral-default-theme, "Take a logo from the Design profile").

A slot is the Title Slide or the corner of every other Slide. A Logo block of the Design profile
comes before the image tokens of the Theme, and those before the Theme's logo resource.
"""
from dataclasses import dataclass

SLOTS = ('title', 'corner')


@dataclass(frozen=True)
class LogoBlock:
    """One Logo block; `location` is the captured file in the output, once it is known."""
    source_uuid: str
    asset: str
    use: str = 'all'
    slides: str = 'all'
    location: str | None = None


def matching_block(slot, scheme, blocks):
    """A block for light or dark Slides comes first, then one for the slot, then the outline order."""
    found = [block for block in blocks if block.use in ('all', slot) and block.slides in ('all', scheme)]
    return min(found, key=lambda block: (block.slides == 'all', block.use == 'all'), default=None)


def logo_for(slot, scheme, blocks, theme):
    """The location of the logo, or None.

    `theme` holds the Theme's logo resource as `logo` and one entry for each image token that the
    Template declares. Without `logo-corner` the Template has no corner.
    """
    token = 'logo-' + slot
    if slot == 'corner' and token not in theme:
        return None
    block = matching_block(slot, scheme, blocks)
    if block is not None:
        return block.location
    return (theme.get(token + '-dark') if scheme == 'dark' else None) or theme.get(token) \
        or (theme.get('logo') if slot == 'title' else None)


def used_blocks(target, blocks, *, corner):
    """The blocks whose image the output shows: the Document has one logo, in its title block."""
    places = [('title', 'light')] if target == 'document' else \
        [(slot, scheme) for slot in SLOTS if slot == 'title' or corner for scheme in ('light', 'dark')]
    matching = [matching_block(slot, scheme, blocks) for slot, scheme in places]
    return tuple(block for block in blocks if block in matching)
