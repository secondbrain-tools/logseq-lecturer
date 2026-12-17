"""Inject native Typst into captured template bytes, never mutable graph text."""
import re
from jinja2 import Environment,StrictUndefined,TemplateError
from app.logseq.native import NativeDataError


def render_document_shell(template_bytes,body,*,metadata,language):
    from .typst_renderer import string
    try:
        raw=template_bytes.decode('utf-8')
        direct=raw.count('{{ content }}')+raw.count('{{content}}')
        markers=re.compile(r'(?s)//<<content_placeholder_start>>.*?//<<content_placeholder_end>>')
        if len(markers.findall(raw))+direct!=1:
            raise NativeDataError('NATIVE_TEMPLATE_CONTENT_BOUNDARY_INVALID')
        # The shell owns page margins/chrome. Page columns and all target
        # authoring settings remain controlled by the native document emitter.
        body=body.replace('#set page(paper:"a4",margin:18mm,numbering:"1")\n','')
        values={k:string(metadata.get(k,''))[1:-1] for k in ('title','subtitle','author','date')}
        values.update(doc_language=language.split('-')[0],content=body if direct else '',title_section='')
        rendered=Environment(undefined=StrictUndefined,autoescape=False).from_string(raw).render(**values)
        if markers.search(rendered):rendered=markers.sub(lambda _:body,rendered,count=1)
        return rendered
    except (UnicodeError,TemplateError) as error:
        raise NativeDataError('NATIVE_TEMPLATE_RENDER_FAILED') from error


class PresentationTemplateError(NativeDataError):
    def __init__(self, template_id, filename, detail):
        super().__init__('PRESENTATION_TEMPLATE_ERROR')
        self.args = (self.code+': '+template_id+' / '+filename+': '+str(detail),)


class PresentationShell:
    """Version 1 template API. All includes and inheritance use captured bytes."""
    def __init__(self, template_bytes, *, bundle, template_name, template_id, base_bytes):
        from jinja2 import FunctionLoader
        self.template_id = template_id
        self.template_name = template_name
        base = base_bytes.decode('utf-8')
        sources = {'lecturer/base.html': base, template_name: template_bytes.decode('utf-8')}

        def load(name):
            if name in sources:
                return sources[name]
            if name.endswith(('.html', '.jinja')) and name in bundle:
                return bundle[name].decode('utf-8')
            return None

        self.env = Environment(loader=FunctionLoader(load), undefined=StrictUndefined, autoescape=True)

    def render(self, **values):
        try:
            return self.env.get_template(self.template_name).render(**values)
        except TemplateError as error:
            self.fail(error)

    def fail(self, error):
        location = getattr(error, 'name', None) or self.template_name
        raise PresentationTemplateError(self.template_id, location, error) from error


def render_presentation_shell(template_bytes, *, body, title, theme_css):
    """Compatibility for external shells using the existing body placeholder."""
    from markupsafe import Markup
    try:
        raw = template_bytes.decode('utf-8')
        if raw.count('{{ body }}') + raw.count('{{body}}') != 1:
            raise NativeDataError('NATIVE_TEMPLATE_CONTENT_BOUNDARY_INVALID')
        return Environment(undefined=StrictUndefined, autoescape=True).from_string(raw).render(
            body=Markup(body), title=title, theme_css=Markup(theme_css.replace('<', '\\3c ')))
    except (UnicodeError, TemplateError) as error:
        raise NativeDataError('NATIVE_TEMPLATE_RENDER_FAILED: '+str(error)) from error


def presentation_options(text, template_id, filename):
    import json, math
    try:
        options = json.loads(text)
        if set(options) != {'version', 'width', 'height', 'margin', 'controls', 'progress'}:
            raise ValueError('Expected version, width, height, margin, controls and progress')
        if type(options['version']) is not int or options['version'] != 1:
            raise ValueError('Unsupported presentation interface version')
        for key in ('width', 'height'):
            if type(options[key]) is not int or not 100 <= options[key] <= 10000:
                raise ValueError('Invalid canvas '+key)
        if type(options['margin']) not in (int, float) or not math.isfinite(options['margin']) or not 0 <= options['margin'] < .5:
            raise ValueError('Invalid canvas margin')
        if any(type(options[key]) is not bool for key in ('controls', 'progress')):
            raise ValueError('controls and progress must be booleans')
        return options
    except (ValueError, TypeError) as error:
        raise PresentationTemplateError(template_id, filename, error) from error


def validate_slide_composition(html, content, *, template_id, filename):
    """A design can arrange content, but cannot drop or duplicate its cells."""
    from html.parser import HTMLParser
    class Boundaries(HTMLParser):
        def __init__(self):
            super().__init__()
            self.contents = 0
            self.regions = []
            self.tag = None
            self.depth = 0
            self.start = 0
            self.offsets = [0]
            for line in html.splitlines(keepends=True):
                self.offsets.append(self.offsets[-1] + len(line))
        def absolute_position(self):
            line, column = self.getpos()
            return self.offsets[line - 1] + column
        def handle_starttag(self, tag, attrs):
            is_content = 'pub-content' in dict(attrs).get('class', '').split()
            if is_content:
                self.contents += 1
            if self.depth:
                if tag == self.tag:
                    self.depth += 1
            elif is_content:
                self.tag, self.depth = tag, 1
                self.start = self.absolute_position() + len(self.get_starttag_text())
        def handle_endtag(self, tag):
            if self.depth and tag == self.tag:
                self.depth -= 1
                if not self.depth:
                    self.regions.append(html[self.start:self.absolute_position()])
    boundaries = Boundaries(); boundaries.feed(html)
    # The same empty layout wrapper can also occur in a speaker note. Count
    # rendered content inside its own boundary, independently of note markup.
    if boundaries.contents != 1 or len(boundaries.regions) != 1 or content and boundaries.regions[0].count(content) != 1:
        raise PresentationTemplateError(template_id, filename,
            'each slide must contain exactly one .pub-content with its rendered content')
