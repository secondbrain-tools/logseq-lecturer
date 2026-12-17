"""The footer texts of a Slide: placeholders replaced by values of the Lecture.

Change fill-slide-footer-from-publication. Pure rule; the Presentation renderer
supplies the values per Slide.
"""
import re

PLACEHOLDERS = ('title', 'subtitle', 'author', 'date', 'chapter', 'slide', 'slides')
NONE = '{none}'
# A name is a run of lower-case letters between single braces.
_NAME = re.compile(r'(?<!\{)\{([a-z]+)\}(?!\})')


def footer_text(text, values):
    """Return the text with known placeholders replaced, and the unknown names in order of appearance.

    A text equal to ``{none}`` leaves the place empty. Unknown names and anything
    else in braces stay as typed.
    """
    if text == NONE:
        return '', ()
    unknown = []

    def replace(match):
        name = match.group(1)
        if name in PLACEHOLDERS:
            return str(values.get(name, ''))
        if name not in unknown:
            unknown.append(name)
        return match.group(0)

    return _NAME.sub(replace, text), tuple(unknown)
