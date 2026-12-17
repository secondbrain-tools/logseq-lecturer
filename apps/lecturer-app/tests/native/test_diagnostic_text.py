import pathlib,re,unittest

from app.authoring.diagnostics import Diagnostic,SourceLocation
from app.authoring.diagnostic_text import describe,message_spec,support_text,location_text,summary_line,view_data,MESSAGES

APP=pathlib.Path(__file__).resolve().parents[2]/'app'
PARAGRAPH='00000000-0000-0000-0000-000000000042'


def diagnostic(code='PRESENTATION_SLIDE_REQUIRED',severity='error',target='presentation',**location):
    loc=SourceLocation(PARAGRAPH,**location) if location else None
    return Diagnostic(code,'g','p',PARAGRAPH,None,target,severity,location=loc)


class DescribeTests(unittest.TestCase):
    def outside(self):
        return diagnostic(publication_title='Course',chapter=(2,'Architecture'),slide=(6,'Components'),relation='after',
                          excerpt='The interface between client and server is versioned.')

    def test_content_outside_a_slide(self):
        view=describe(self.outside())
        self.assertEqual(view.summary,'Content is outside a slide.')
        self.assertEqual(view.target_label,'Presentation')
        self.assertEqual(view.location_text,'Chapter 2 "Architecture" › after Slide S6 "Components" › "The interface between client and server is versioned."')
        self.assertIn('Indent the block under a Slide, make it a Slide, or remove its Lecturer tag to leave it out of the presentation.',view.action)
        self.assertEqual(view.outcome,'The Presentation was not generated.')
        self.assertEqual(view.technical,{'code':'PRESENTATION_SLIDE_REQUIRED','severity':'error','target':'presentation','node':PARAGRAPH,'slide':'S6'})

    def test_undescribed_warning_names_code_location_and_fallback(self):
        view=describe(diagnostic('WIDGET_FROBNICATED','warning',slide=(3,'Results'),excerpt='Chart'))
        self.assertIn('WIDGET_FROBNICATED',view.summary)
        self.assertEqual(view.location_text,'Slide S3 "Results" › "Chart"')
        self.assertEqual(view.outcome,'The Presentation was generated with a fallback.')

    def test_field_and_parameters(self):
        d=Diagnostic('DIAGNOSTICS_TRUNCATED','g','p',None,None,'document','info',params={'omitted':'3'})
        self.assertIn('3 further errors',describe(d).explanation)
        located=diagnostic('VIEW_KIND_MISMATCH',slide=(1,'Intro'),excerpt='Table',field_key='view',field_title='View')
        self.assertTrue(describe(located).location_text.endswith('› field "View"'))

    def test_copy_for_support_omits_titles_and_text(self):
        text=support_text([self.outside()],'9.9.9')
        for expected in ('PRESENTATION_SLIDE_REQUIRED','error','presentation','S6',PARAGRAPH,'9.9.9'):self.assertIn(expected,text)
        for private in ('Architecture','Components','interface','Course'):self.assertNotIn(private,text)

    def test_copy_location_and_summary(self):
        view=describe(self.outside())
        self.assertIn('after Slide S6 "Components"',location_text(view))
        warning=diagnostic('WIDGET','warning',target='document')
        self.assertEqual(summary_line([self.outside(),self.outside(),warning]),'2 errors prevented the Presentation. The Document (PDF) was generated with 1 warning.')
        self.assertEqual(view_data(view)['location'],view.location_text)


class CatalogCoverageTests(unittest.TestCase):
    """Every code raised while planning or rendering content has a non-generic description."""
    def test_in_scope_codes_are_described(self):
        pattern=re.compile(r"(?:NativeDataError|NativeDiagnostic|Diagnostic|fail)\(\s*'([A-Z][A-Z0-9_]+)'")
        codes=set()
        for package in ('authoring','logseq','renderer','media'):
            for path in (APP/package).rglob('*.py'):codes|=set(pattern.findall(path.read_text()))
        self.assertGreater(len(codes),150)
        self.assertEqual(sorted(c for c in codes if message_spec(c)[1]=='generic'),[])

    def test_explicit_entries_are_complete_sentences(self):
        for code,spec in MESSAGES.items():
            for text in (spec.summary,spec.explanation,spec.action):self.assertTrue(text.endswith('.'),code)


if __name__=='__main__':
    unittest.main()


class ThemeTokenTextTests(unittest.TestCase):
    """declare-theme-tokens, task 2.2: the three token failures name the token and its source."""

    def view(self,code,**params):
        return describe(Diagnostic(code,'g','p',None,None,'presentation','error',params=params))

    def test_an_unknown_token_names_theme_token_and_template(self):
        view=self.view('THEME_TOKEN_UNKNOWN',theme='campus',token='slide-text-sise',template='suite-default')
        self.assertEqual(view.summary,'The theme "campus" sets "slide-text-sise", which the template "suite-default" does not offer.')
        self.assertIn('ignored',view.explanation)
        self.assertIn('catalog show suite-default',view.action)

    def test_a_wrong_value_names_the_token_and_its_source(self):
        view=self.view('THEME_TOKEN_INVALID',theme='campus',token='accent-secondary',source='the theme "campus"')
        self.assertEqual(view.summary,'The value of "accent-secondary" does not fit its type.')
        self.assertIn('"campus"',view.explanation)
        field=self.view('THEME_TOKEN_INVALID',token='slide-text-size',field='Theme extensions',source='the field "Theme extensions"')
        self.assertIn('"Theme extensions"',field.explanation)

    def test_an_invalid_declaration_names_the_template(self):
        view=self.view('TEMPLATE_TOKEN_DECLARATION_INVALID',template='campus-copy',token='font-size')
        self.assertEqual(view.summary,'The template "campus-copy" declares "font-size" in a form Lecturer cannot use.')


class FontTextTests(unittest.TestCase):
    """ship-fonts-with-themes, tasks 2.2 and 3.4: the font failures name artifact, family and file."""

    def view(self,code,**params):
        return describe(Diagnostic(code,'g','p',None,None,'presentation','error',params=params))

    def test_each_failure_names_artifact_family_and_file(self):
        for code in ('FONT_FILE_MISSING','FONT_FILE_UNSUPPORTED','FONT_FAMILY_MISMATCH'):
            view=self.view(code,artifact='campus',family='Campus Sans',file='campus-regular.ttf',found='Source Serif 4')
            text=view.summary+' '+view.explanation+' '+view.action
            for part in ('"campus"','"Campus Sans"','"campus-regular.ttf"'):self.assertIn(part,text,code)
        self.assertIn('"Source Serif 4"',self.view('FONT_FAMILY_MISMATCH',artifact='campus',family='Campus Sans',file='f.ttf',found='Source Serif 4').summary)

    def test_an_invalid_declaration_names_artifact_and_family(self):
        view=self.view('FONT_DECLARATION_INVALID',artifact='campus',family='DejaVu Sans')
        self.assertEqual(view.summary,'The font family "DejaVu Sans" of "campus" is declared in a form Lecturer cannot use.')

    def test_a_fallback_names_the_family_and_the_available_ones(self):
        for code in ('HTML_THEME_FONT_FALLBACK','DOCUMENT_THEME_FONT_FALLBACK'):
            view=self.view(code,family='Helvetica Neue',available='DejaVu Sans, DejaVu Sans Mono, Source Sans Pro')
            self.assertIn('"Helvetica Neue"',view.summary)
            self.assertIn('DejaVu Sans, DejaVu Sans Mono, Source Sans Pro',view.explanation)
