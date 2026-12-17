"""Target style data and job-scoped dates. No graph writes or code interpolation."""
from __future__ import annotations
from dataclasses import dataclass
from pathlib import PurePosixPath
from datetime import datetime, date, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from collections.abc import Mapping
import json
import math
import re
from app.contracts import immutable
from app.contracts.semantics import spacing
from app.logseq.native import NativeDataError

SIDES = ('top', 'right', 'bottom', 'left')
LENGTH = re.compile(r'(-?(?:\d+(?:\.\d*)?|\.\d+))(px|pt|pc|mm|cm|in|em|rem|%|vw|vh|vmin|vmax)?$', re.I)


@dataclass(frozen=True)
class TargetLength:
    css: str | None
    typst: str | None
    diagnostics: tuple[str, ...] = ()


def convert_length(value, *, font_pt=12, root_font_pt=12, percentage_base_pt=None,
                   fallback=None, allow_negative=False):
    """Return a validated expression from a closed numeric grammar, never CSS code."""
    text = str(value).strip().lower()
    if text in ('none', 'auto', 'fit-content', 'max-content', 'min-content'):
        return TargetLength(text, fallback, ('NONPORTABLE_DOCUMENT_LENGTH',))
    match = LENGTH.fullmatch(text)
    if not match:
        # CSS expressions are a presentation capability. They remain data; the
        # document gets a content-sized fallback with a named diagnostic.
        if re.fullmatch(r'(?:calc|min|max|clamp|var)\([^;{}<>"\\]+\)', text):
            return TargetLength(text, fallback, ('NONPORTABLE_DOCUMENT_LENGTH',))
        raise NativeDataError('STYLE_LENGTH_INVALID', text)
    number = float(match[1]); unit = match[2] or ''
    if not math.isfinite(number) or number < 0 and not allow_negative or not unit and number != 0:
        raise NativeDataError('STYLE_LENGTH_INVALID', text)
    if not unit:
        return TargetLength('0', '0pt')
    factors = {'px': .75, 'pt': 1, 'pc': 12, 'mm': 72/25.4, 'cm': 72/2.54, 'in': 72,
               'em': font_pt, 'rem': root_font_pt}
    if unit in factors:
        return TargetLength(text, f'{number * factors[unit]:.8g}pt')
    if unit == '%' and percentage_base_pt is not None:
        return TargetLength(text, f'{number * percentage_base_pt / 100:.8g}pt')
    return TargetLength(text, fallback, ('NONPORTABLE_DOCUMENT_LENGTH',))


def resolve_box(candidates, levels, box):
    """Expand at each precedence level BEFORE comparing individual sides."""
    result = {}; provenance = {}
    paths = {component: candidates.get(f'box.{box}' + (f'.{component}' if component != 'shorthand' else ''), ())
             for component in ('shorthand', *SIDES)}
    for level in levels:
        current = {component: next((c for c in items if c.level == level and c.state not in ('missing', 'inherit')), None)
                   for component, items in paths.items()}
        remaining = [side for side in SIDES if side not in result]
        if not remaining:
            break
        for side in remaining:
            chosen = current[side] or current['shorthand']
            if chosen is None:
                continue
            if chosen.state == 'invalid':
                raise NativeDataError(chosen.error, chosen.source_uuid, field=chosen.field)
            raw = '0' if chosen.value == 'none' else str(chosen.value)
            try:
                expanded = spacing(raw, box=box) if chosen is current['shorthand'] else spacing(sides={side: raw}, box=box)
            except ValueError as error:
                raise NativeDataError('NONPORTABLE_SPACING', chosen.source_uuid, field=chosen.field) from error
            result[side] = expanded[side]
            provenance[side] = {'field': chosen.field, 'sourceUuid': chosen.source_uuid, 'level': level}
    return result, provenance


COLORS = {'black': '#000000', 'white': '#ffffff', 'red': '#ff0000', 'green': '#008000',
          'blue': '#0000ff', 'gray': '#808080', 'grey': '#808080', 'orange': '#ffa500',
          'purple': '#800080', 'yellow': '#ffff00', 'transparent': '#00000000',
          'navy': '#000080', 'teal': '#008080', 'lime': '#00ff00', 'maroon': '#800000',
          'silver': '#c0c0c0', 'aqua': '#00ffff', 'fuchsia': '#ff00ff', 'olive': '#808000'}


def color(value):
    text = str(value).strip().lower()
    if text in COLORS:
        return COLORS[text]
    if re.fullmatch(r'#[0-9a-f]{3,4}|#[0-9a-f]{6}(?:[0-9a-f]{2})?', text):
        return '#' + ''.join(c * 2 for c in text[1:]) if len(text) in (4, 5) else text
    match = re.fullmatch(r'rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)', text)
    if match and all(int(c) <= 255 for c in match.groups()):
        return '#' + ''.join(f'{int(c):02x}' for c in match.groups())
    raise NativeDataError('THEME_COLOR_INVALID', text)


def _luminance(value):
    """Relative luminance of a colour (WCAG 2); transparency is ignored."""
    digits = color(value)[1:7]
    channels = [int(digits[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    red, green, blue = (c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in channels)
    return .2126 * red + .7152 * green + .0722 * blue


def is_dark(background, text):
    """Whether a Slide with these colours is dark: its text is lighter than its background."""
    return _luminance(text) > _luminance(background)


SLIDE_VARIANTS = ('standard', 'inverse')


def variant_colors(theme, variant):
    """Background and text colour of a Slide variant (change add-inverse-slide-variant).

    An inverse colour that the Theme does not set is the other standard colour.
    """
    values = theme.css if theme is not None else {}
    background, text = values.get('background', '#ffffff'), values.get('text', '#000000')
    if variant != 'inverse':
        return background, text
    tokens = theme.tokens if theme is not None else {}
    return tuple(tokens[name].css if name in tokens else fallback
                 for name, fallback in (('inverse-background', text), ('inverse-text', background)))


def validate_extensions(raw):
    if isinstance(raw, str):
        try:
            raw = json.loads(raw, parse_constant=lambda v: (_ for _ in ()).throw(ValueError(v)))
        except ValueError as error:
            raise NativeDataError('THEME_EXTENSIONS_INVALID') from error
    if not isinstance(raw, Mapping):
        raise NativeDataError('THEME_EXTENSIONS_OBJECT_REQUIRED')
    def check(value, depth=0):
        if depth > 16:
            raise NativeDataError('THEME_EXTENSIONS_DEPTH_LIMIT')
        if isinstance(value, Mapping):
            if any(not isinstance(k, str) or len(k) > 256 for k in value):
                raise NativeDataError('THEME_EXTENSIONS_KEY_INVALID')
            return {k: check(v, depth+1) for k, v in value.items()}
        if isinstance(value, (list, tuple)):
            return [check(v, depth+1) for v in value]
        if value is None or isinstance(value, (str, bool, int)) or isinstance(value, float) and math.isfinite(value):
            return value
        raise NativeDataError('THEME_EXTENSIONS_DATA_REQUIRED')
    result = check(raw)
    if len(json.dumps(result, ensure_ascii=False, allow_nan=False).encode()) > 65536:
        raise NativeDataError('THEME_EXTENSIONS_SIZE_LIMIT')
    return immutable(result)


TOKEN_NAME = re.compile(r'[a-z][a-z0-9-]{0,63}')
TOKEN_TYPES = ('color', 'length', 'font', 'image')
TOKEN_OUTPUTS = ('presentation', 'document')


class TokenError(ValueError):
    """A declaration or a value that does not fit a Theme token; callers name the source."""


@dataclass(frozen=True)
class TokenDeclaration:
    """A Theme token that a Template declares (neutral-default-theme, "Declare and resolve Theme tokens")."""
    name: str
    type: str
    outputs: tuple
    default: str | None = None
    description: str | None = None


@dataclass(frozen=True)
class ResolvedToken:
    """A declared token with the value of its first source; None when no source has one."""
    name: str
    type: str
    value: str | None
    theme: str | None = None  # The Theme that supplies the file of an image token.


@dataclass(frozen=True)
class TokenValue:
    type: str
    css: str
    typst: str


def token_value(type_, raw):
    """Return the CSS and Typst forms of a token value, or raise TokenError.

    A `font` value is a family name; `_token_values` turns an available one into its font stack.
    """
    if type_ == 'font':
        if not family_name_valid(raw):
            raise TokenError(raw)
        return TokenValue(type_, raw, json.dumps(raw, ensure_ascii=False))
    if type_ == 'color':
        try:
            normalized = color(raw) if isinstance(raw, str) else None
        except NativeDataError:
            normalized = None
        if normalized is None:
            raise TokenError(raw)
        return TokenValue(type_, normalized, 'rgb(' + json.dumps(normalized) + ')')
    if type_ == 'length':
        text = raw.strip().lower() if isinstance(raw, str) else ''
        match = LENGTH.fullmatch(text)
        if not match or not match[2] or match[2] not in ('px', 'pt', 'pc', 'mm', 'cm', 'in') or float(match[1]) < 0:
            raise TokenError(raw)
        converted = convert_length(text)
        return TokenValue(type_, converted.css, converted.typst)
    if type_ == 'image':
        # A file of the Theme; NativeProcessor checks that the Theme declares it and that it is an image.
        path = PurePosixPath(raw) if isinstance(raw, str) and raw.strip() and '\\' not in raw else None
        if path is None or path.is_absolute() or '..' in path.parts:
            raise TokenError(raw)
        return TokenValue(type_, raw, json.dumps(raw, ensure_ascii=False))
    raise TokenError(type_)


def token_declarations(raw, template_outputs):
    """Read a Template's `theme-tokens`; raise TokenError naming the offending token."""
    if raw is None:
        return ()
    if not isinstance(raw, Mapping):
        raise TokenError('theme-tokens')
    result = []
    for name, spec in raw.items():
        if not isinstance(name, str) or not TOKEN_NAME.fullmatch(name) or not isinstance(spec, Mapping):
            raise TokenError(str(name))
        unknown = set(spec) - {'type', 'outputs', 'default', 'description'}
        type_ = spec.get('type')
        outputs = spec.get('outputs', list(template_outputs))
        if unknown or type_ not in TOKEN_TYPES or not isinstance(outputs, (list, tuple)) or not outputs \
                or any(o not in TOKEN_OUTPUTS or o not in template_outputs for o in outputs):
            raise TokenError(name)
        default = spec.get('default')
        if default is not None:
            try:
                if type_ == 'image':
                    raise TokenError(name)
                default = token_value(type_, default).css
            except TokenError:
                raise TokenError(name) from None
        description = spec.get('description')
        if description is not None and not isinstance(description, str):
            raise TokenError(name)
        result.append(TokenDeclaration(name, type_, tuple(dict.fromkeys(outputs)), default, description))
    return tuple(result)


# ship-fonts-with-themes: font families that a Template or Theme ships.
BUNDLED_FAMILIES = ('DejaVu Sans', 'DejaVu Sans Mono')
FONT_SUFFIXES = ('.ttf', '.otf')


def family_name_valid(value):
    """The rule of Theme font: a non-empty text on one line."""
    return isinstance(value, str) and bool(value.strip()) and not any(c in value for c in '\x00\n\r')


class FontDeclarationError(ValueError):
    """A font declaration of the wrong shape; the argument is the family or the key."""


@dataclass(frozen=True)
class FontDeclaration:
    """A family that an artifact declares, with the captured paths of its files."""
    artifact: str
    family: str
    files: tuple


@dataclass(frozen=True)
class FontFace:
    """One face of a shipped family, read from its file; `path` is the file's captured path."""
    family: str
    weight: int
    style: str
    path: str


def font_declarations(raw, include_paths, artifact, prefix=''):
    """Validate the manifest member `fonts` of one artifact; files get `prefix` as captured paths."""
    if raw is None:
        return ()
    if not isinstance(raw, Mapping):
        raise FontDeclarationError('fonts')
    bundled = {name.casefold() for name in BUNDLED_FAMILIES}
    result = []
    for family, files in raw.items():
        if not family_name_valid(family) or family.strip().casefold() in bundled:
            raise FontDeclarationError(str(family))
        if (not isinstance(files, (list, tuple)) or not files or len(set(map(str, files))) != len(files)
                or any(not isinstance(f, str) or f not in (include_paths or ()) or not f.lower().endswith(FONT_SUFFIXES) for f in files)):
            raise FontDeclarationError(family)
        result.append(FontDeclaration(artifact, family, tuple(prefix + f for f in files)))
    return tuple(result)


def available_families(shipped=None):
    """The bundled families and the shipped ones, each with its faces (bundled: none listed)."""
    return immutable({**{name: () for name in BUNDLED_FAMILIES}, **dict(shipped or {})})


def font_notice(family, families):
    """Parameters of the notice for a requested family that is not available."""
    return {'family': family, 'available': ', '.join(sorted(families, key=str.casefold))}


def font_stack(family):
    """CSS and Typst forms of a family followed by DejaVu Sans for the characters it lacks."""
    names = [family] if family in BUNDLED_FAMILIES else [family, 'DejaVu Sans']
    return (','.join(json.dumps(n, ensure_ascii=False) for n in names),
            '(' + ','.join(json.dumps(n, ensure_ascii=False) for n in names) + ',)')


@dataclass(frozen=True)
class Theme:
    css: Mapping
    typst: Mapping
    extensions: Mapping
    diagnostics: tuple
    tokens: Mapping = immutable({})
    families: Mapping = available_families()
    # Notices for a requested family that is not available: (field, family).
    font_fallbacks: tuple = ()


def document_font(theme):
    """The shipped or bundled family of a Document's text: the Theme font, else the token `document-font`.

    None stands for the renderer's DejaVu Sans, also when the Theme font is not available.
    """
    if 'font' in theme.typst:
        return theme.typst['font'] if theme.typst['font'] in theme.families else None
    token = theme.tokens.get('document-font')
    return json.loads('[' + token.css + ']')[0] if token else None


def _token_values(tokens, extensions, families, fallbacks):
    """Apply Theme extensions to resolved tokens: the Design profile's value comes first."""
    result = {}
    for token in tokens or ():
        raw = extensions.get(token.name, token.value) if isinstance(extensions, Mapping) else token.value
        # An author sets a logo with a Logo block, never with a text.
        by_text = token.type == 'image' and isinstance(extensions, Mapping) and token.name in extensions
        if raw is None:
            continue
        try:
            value = token_value(token.type, None if by_text else raw)
            if token.type == 'font':
                if raw not in families:
                    fallbacks.append(('token.' + token.name, raw))
                    continue
                value = TokenValue('font', *font_stack(raw))
            result[token.name] = value
        except TokenError:
            error = NativeDataError('THEME_TOKEN_INVALID', field='theme_extensions', detail=token.name)
            error.params = {'token': token.name, 'field': 'Theme extensions', 'source': 'the field "Theme extensions"'}
            raise error from None
    return immutable(result)


def theme_values(settings, tokens=(), families=None):
    css = {}; typst = {}; diagnostics = []; fallbacks = []
    families = available_families() if families is None else families
    for path, value in settings.items():
        if not path.startswith('theme.') or path == 'theme.extensions':
            continue
        name = path[6:]
        if name == 'font':
            if not family_name_valid(value):
                raise NativeDataError('THEME_FONT_INVALID')
            if value in families:
                css[name] = font_stack(value)[0]
            else:
                css[name] = json.dumps('DejaVu Sans')
                fallbacks.append(('theme.font', value))
            typst[name] = value  # A string value, not a source-code expression.
        elif name in ('spacing', 'radius'):
            converted = convert_length(value, fallback='0pt')
            css[name] = converted.css; typst[name] = converted.typst
            diagnostics.extend(f'{code}:{path}' for code in converted.diagnostics)
        else:
            css[name] = typst[name] = color(value)
    extensions = validate_extensions(settings.get('theme.extensions', {}))
    values = _token_values(tokens, extensions, families, fallbacks)
    return Theme(immutable(css), immutable(typst), extensions, tuple(diagnostics), values,
                 immutable(dict(families)), tuple(fallbacks))


@dataclass(frozen=True)
class ExportClock:
    timestamp: datetime
    timezone_name: str

    def __post_init__(self):
        if not isinstance(self.timestamp, datetime) or self.timestamp.tzinfo is None or self.timestamp.utcoffset() is None:
            raise NativeDataError('EXPORT_TIMESTAMP_TIMEZONE_REQUIRED')
        try:
            ZoneInfo(self.timezone_name)
        except (ZoneInfoNotFoundError, ValueError) as error:
            raise NativeDataError('EXPORT_TIMEZONE_INVALID') from error
        object.__setattr__(self, 'timestamp', self.timestamp.astimezone(timezone.utc))

    @classmethod
    def start(cls, timezone_name='UTC'):
        return cls(datetime.now(timezone.utc), timezone_name)

    def metadata(self, root, settings):
        from .dates import DATE_FORMATS, format_date
        mode = settings.get('metadata.dateMode', 'generation')
        # add-date-format-setting: Lecture, Design profile, Template default, then ISO.
        fmt = settings.get('metadata.dateFormat') or 'iso'
        if fmt not in DATE_FORMATS:
            raise NativeDataError('PUBLICATION_DATE_FORMAT_INVALID', root.source_uuid, field='date_format')
        iso = ''
        if mode == 'generation':
            day = self.timestamp.astimezone(ZoneInfo(self.timezone_name)).date()
            iso, label = day.isoformat(), format_date(day, fmt)
        elif mode == 'fixed':
            try:
                day = date.fromisoformat(settings['metadata.date'])
            except (KeyError, ValueError, TypeError) as error:
                raise NativeDataError('PUBLICATION_DATE_REQUIRED', root.source_uuid, field='publication_date') from error
            iso, label = day.isoformat(), format_date(day, fmt)
        elif mode == 'custom':
            label = settings.get('metadata.dateLabel')
            if not isinstance(label, str) or not label.strip():
                raise NativeDataError('PUBLICATION_DATE_LABEL_REQUIRED', root.source_uuid, field='date_label')
        elif mode == 'none':
            label = ''
        else:
            raise NativeDataError('PUBLICATION_DATE_MODE_INVALID', root.source_uuid)
        return immutable({'title': root.title, 'subtitle': settings.get('metadata.subtitle', ''),
                          'author': settings.get('metadata.author', ''),
                          'description': settings.get('metadata.description', ''),
                          'date': label, 'dateIso': iso, 'dateFormat': fmt, 'dateMode': mode,
                          'exportTimestamp': self.timestamp.isoformat(), 'timezone': self.timezone_name})
