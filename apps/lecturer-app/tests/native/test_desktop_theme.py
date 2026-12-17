"""Desktop typefaces: fontconfig preparation and Tk font roles (suite-distribution,
"Render desktop text with the packaged typefaces")."""
import json
import os
import pathlib
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

import tkinter as tk
import tkinter.font  # noqa: F401  (tk.font in the theme tests)
from tkinter import ttk

from app.ui import fonts, theme

APP_ROOT = pathlib.Path(__file__).resolve().parents[2]


class PrepareEnvironmentTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = pathlib.Path(self.temp.name)
        self.home = self.root / 'home'
        self.home.mkdir()
        self.environ = {'HOME': str(self.home), 'XDG_CACHE_HOME': str(self.root / 'cache')}

    def tearDown(self):
        self.temp.cleanup()

    def prepare(self):
        with patch.object(sys, 'platform', 'linux'):
            return fonts.prepare_environment(self.environ)

    def test_points_fontconfig_at_the_packaged_fonts_and_the_host_configuration(self):
        path = self.prepare()
        self.assertEqual(path, self.root / 'cache/logseq-lecturer/fontconfig/fonts.conf')
        self.assertEqual(self.environ['FONTCONFIG_FILE'], str(path))
        config = path.read_text()
        self.assertIn('<include ignore_missing="yes">/etc/fonts/fonts.conf</include>', config)
        self.assertIn(f'<dir>{fonts.packaged_fonts_dir()}</dir>', config)
        self.assertIn(f'<cachedir>{path.parent / "cache"}</cachedir>', config)
        self.assertTrue((fonts.packaged_fonts_dir() / 'DejaVuSans.ttf').is_file())

    def test_copies_no_font_files_into_the_home_directory(self):
        self.environ.pop('XDG_CACHE_HOME')
        path = self.prepare()
        self.assertEqual(path, self.home / '.cache/logseq-lecturer/fontconfig/fonts.conf')
        written = sorted(str(p.relative_to(self.home)) for p in self.home.rglob('*') if p.is_file())
        self.assertEqual(written, ['.cache/logseq-lecturer/fontconfig/fonts.conf'])

    def test_includes_an_operator_configuration_instead_of_the_host_default(self):
        self.environ['FONTCONFIG_FILE'] = '/opt/site/fonts.conf'
        config = self.prepare().read_text()
        self.assertIn('<include ignore_missing="yes">/opt/site/fonts.conf</include>', config)
        self.assertNotIn('/etc/fonts/fonts.conf', config)

    def test_a_second_call_does_not_include_its_own_configuration(self):
        first = self.prepare()
        second = self.prepare()
        self.assertEqual(first, second)
        self.assertIn('/etc/fonts/fonts.conf', second.read_text())
        self.assertNotIn(f'>{second}</include>', second.read_text())

    def test_an_unwritable_cache_leaves_the_environment_unchanged(self):
        (self.root / 'cache').write_text('not a directory')
        self.assertIsNone(self.prepare())
        self.assertNotIn('FONTCONFIG_FILE', self.environ)

    def test_other_platforms_keep_their_native_fonts(self):
        with patch.object(sys, 'platform', 'win32'):
            self.assertIsNone(fonts.prepare_environment(self.environ))
        self.assertNotIn('FONTCONFIG_FILE', self.environ)


PROBE = r'''
import json, sys, tkinter as tk, tkinter.font as tkfont
from app.ui import fonts
fonts.prepare_environment()
try:
    root = tk.Tk()
except tk.TclError as error:
    print(json.dumps({'skip': str(error)})); sys.exit(0)
root.withdraw()
applied = fonts.configure_tkinter(root)
def actual(name):
    font = tkfont.nametofont(name, root)
    return {'family': font.actual('family'), 'size': font.actual('size'), 'weight': font.actual('weight')}
regular = tkfont.Font(root, family='DejaVu Sans', size=10)
bold = tkfont.Font(root, family='DejaVu Sans', size=10, weight='bold')
sample = 'Generate the selected Presentation'
print(json.dumps({
    'fontsystem': root.tk.eval('::tk::pkgconfig get fontsystem'),
    'applied': applied,
    'families': sorted(f for f in tkfont.families(root) if f.startswith('DejaVu')),
    'roles': {name: actual(name) for name in ('TkDefaultFont', 'TkTextFont', 'TkFixedFont', 'TkHeadingFont', 'TkSmallCaptionFont')},
    'bold_wider': bold.measure(sample) > regular.measure(sample),
}))
root.destroy()
'''


class FontRoleTests(unittest.TestCase):
    """Runs Tk in a fresh process: fontconfig reads FONTCONFIG_FILE only once per process."""

    def test_named_fonts_use_the_packaged_typefaces_on_a_host_without_dejavu(self):
        if not sys.platform.startswith('linux'):
            self.skipTest('fontconfig preparation applies to Linux only')
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            (root / 'home').mkdir()
            host = root / 'host-fonts.conf'
            host.write_text('<?xml version="1.0"?>\n<fontconfig></fontconfig>\n')
            env = {**os.environ, 'HOME': str(root / 'home'), 'XDG_CACHE_HOME': str(root / 'cache'),
                   'FONTCONFIG_FILE': str(host), 'PYTHONPATH': str(APP_ROOT)}
            result = subprocess.run([sys.executable, '-c', PROBE], env=env, cwd=APP_ROOT,
                                    capture_output=True, text=True, timeout=60)
            self.assertEqual(result.returncode, 0, result.stderr)
            report = json.loads(result.stdout.strip().splitlines()[-1])
            if 'skip' in report:
                self.skipTest('no display: ' + report['skip'])
            if report['fontsystem'] != 'xft':
                self.skipTest(f"embedded Tk uses the {report['fontsystem']} font system; run on the pinned 3.13.18 interpreter")
            self.assertTrue(report['applied'])
            self.assertEqual(report['families'], ['DejaVu Sans', 'DejaVu Sans Mono'])
            roles = report['roles']
            self.assertEqual(roles['TkDefaultFont'], {'family': 'DejaVu Sans', 'size': 10, 'weight': 'normal'})
            self.assertEqual(roles['TkTextFont']['family'], 'DejaVu Sans')
            self.assertEqual(roles['TkFixedFont'], {'family': 'DejaVu Sans Mono', 'size': 10, 'weight': 'normal'})
            self.assertEqual(roles['TkHeadingFont'], {'family': 'DejaVu Sans', 'size': 10, 'weight': 'bold'})
            self.assertEqual(roles['TkSmallCaptionFont']['size'], 9)
            self.assertTrue(report['bold_wider'], 'bold text must use the DejaVu Sans Bold face')
            self.assertFalse((root / 'home/.local/share/fonts').exists())



class ContrastTests(unittest.TestCase):
    def test_contrast_ratio_matches_the_wcag_definition(self):
        self.assertAlmostEqual(theme.contrast_ratio('#000000', '#FFFFFF'), 21.0, places=2)
        self.assertAlmostEqual(theme.contrast_ratio('#777777', '#FFFFFF'), 4.48, places=2)
        self.assertEqual(theme.contrast_ratio('#123456', '#123456'), 1.0)

    def test_every_text_pair_meets_aa(self):
        for scheme, palette in theme.PALETTES.items():
            for foreground, background in theme.TEXT_PAIRS:
                with self.subTest(scheme=scheme, foreground=foreground, background=background):
                    ratio = theme.contrast_ratio(palette[foreground], palette[background])
                    self.assertGreaterEqual(ratio, 4.5, f'{scheme}: {foreground} on {background}: {ratio:.2f}')

    def test_every_control_and_status_mark_meets_the_non_text_minimum(self):
        for scheme, palette in theme.PALETTES.items():
            for foreground, background in theme.CONTROL_PAIRS:
                with self.subTest(scheme=scheme, foreground=foreground, background=background):
                    ratio = theme.contrast_ratio(palette[foreground], palette[background])
                    self.assertGreaterEqual(ratio, 3.0, f'{scheme}: {foreground} on {background}: {ratio:.2f}')

    def test_both_colour_schemes_define_the_same_tokens(self):
        """add-dark-colour-scheme, task 2.1."""
        self.assertEqual(set(theme.PALETTES), {'light', 'dark'})
        self.assertEqual(set(theme.PALETTES['dark']), set(theme.PALETTES['light']))
        self.assertEqual(theme.TOKENS, theme.PALETTES['light'])
        # A dark scheme: dark surfaces, light text.
        dark = theme.PALETTES['dark']
        self.assertLess(theme._luminance(dark['surface']), 0.05)
        self.assertGreater(theme._luminance(dark['text']), 0.7)

    def test_a_token_colour_maps_to_the_same_token_of_the_other_scheme(self):
        """add-dark-colour-scheme, task 2.2: light ``field`` and ``on_accent`` share #FFFFFF; the option decides."""
        light, dark = theme.PALETTES['light'], theme.PALETTES['dark']
        recolour = theme.colour_mapping(light, dark)
        self.assertEqual(recolour('background', light['field'].lower()), dark['field'])
        self.assertEqual(recolour('selectbackground', light['accent_soft']), dark['accent_soft'])
        self.assertEqual(recolour('foreground', light['on_accent']), dark['on_accent'])
        self.assertEqual(recolour('foreground', light['text']), dark['text'])
        self.assertIsNone(recolour('background', '#123456'))
        self.assertIsNone(recolour('background', ''))
        back = theme.colour_mapping(dark, light)
        self.assertEqual(back('background', dark['field']), light['field'])

    def test_pairs_cover_the_body_hint_selection_accent_and_status_colours(self):
        self.assertTrue({('text', 'surface'), ('text', 'field'), ('muted', 'surface'), ('muted', 'field'),
                         ('text', 'accent_soft'), ('on_accent', 'accent')} <= set(theme.TEXT_PAIRS))
        marks = {foreground for foreground, _ in theme.CONTROL_PAIRS}
        self.assertTrue({'accent', 'ok', 'warn', 'error', 'control'} <= marks)


def light_leftovers(root):
    """Colour options and tags that still hold a light-only token after switching to dark."""
    light_only = {value.upper() for value in theme.PALETTES['light'].values()} - \
        {value.upper() for value in theme.PALETTES['dark'].values()}
    found, pending = [], [root]
    while pending:
        widget = pending.pop()
        pending.extend(widget.winfo_children())
        for option in theme.COLOUR_OPTIONS:
            try:
                value = str(widget.cget(option))
            except tk.TclError:
                continue
            if value.upper() in light_only:
                found.append((str(widget), option, value))
        if isinstance(widget, tk.Text):
            for tag in widget.tag_names():
                for option in ('foreground', 'background'):
                    if str(widget.tag_cget(tag, option)).upper() in light_only:
                        found.append((str(widget), tag, option))
        if isinstance(widget, ttk.Treeview):
            for tag in widget.tk.splitlist(widget.tk.call(widget, 'tag', 'names')):
                for option in ('foreground', 'background'):
                    if str(widget.tag_configure(tag, option)).upper() in light_only:
                        found.append((str(widget), tag, option))
    return found


def tk_root():
    try:
        root = tk.Tk()
    except tk.TclError as error:
        raise unittest.SkipTest(f'Tk display unavailable: {error}')
    root.withdraw()
    return root


class ThemeTests(unittest.TestCase):
    def setUp(self):
        self.root = tk_root()
        self.style = theme.apply(self.root)

    def tearDown(self):
        self.root.destroy()

    def test_applies_the_lecturer_theme_on_clam(self):
        self.assertEqual(self.style.theme_use(), 'lecturer')
        self.assertEqual(self.style.lookup('.', 'background'), theme.TOKENS['surface'])
        self.assertEqual(self.style.lookup('.', 'foreground'), theme.TOKENS['text'])
        self.assertEqual(self.root.cget('background'), theme.TOKENS['surface'])

    def test_named_styles_use_the_tokens_and_type_scale(self):
        self.assertEqual(self.style.lookup('Accent.TButton', 'background'), theme.TOKENS['accent'])
        self.assertEqual(self.style.lookup('Accent.TButton', 'foreground'), theme.TOKENS['on_accent'])
        self.assertEqual(self.style.lookup('Hint.TLabel', 'foreground'), theme.TOKENS['muted'])
        self.assertEqual(self.style.lookup('Treeview', 'fieldbackground'), theme.TOKENS['field'])
        sizes = {name: tk.font.nametofont(self.style.lookup(style, 'font'), self.root).actual('size')
                 for name, style in (('title', 'Title.TLabel'), ('section', 'Section.TLabel'), ('hint', 'Hint.TLabel'))}
        self.assertEqual(sizes, {'title': 14, 'section': 11, 'hint': 9})
        weight = tk.font.nametofont(self.style.lookup('Title.TLabel', 'font'), self.root).actual('weight')
        self.assertEqual(weight, 'bold')

    def test_classic_widgets_take_their_colours_from_the_option_database(self):
        listbox = tk.Listbox(self.root)
        text = tk.Text(self.root)
        frame = tk.Frame(self.root)
        self.assertEqual(listbox.cget('background'), theme.TOKENS['field'])
        self.assertEqual(listbox.cget('selectbackground'), theme.TOKENS['accent_soft'])
        self.assertEqual(text.cget('background'), theme.TOKENS['field'])
        self.assertEqual(frame.cget('background'), theme.TOKENS['surface'])

    def test_option_rules_leave_ttk_widget_options_to_their_styles(self):
        label = ttk.Label(self.root, style='Title.TLabel')
        self.assertEqual(str(label.cget('font')), '')
        self.assertEqual(str(label.cget('background')), '')
        self.assertEqual(str(label.cget('foreground')), '')

    def test_buttons_restate_the_clam_defaults_that_draw_their_border(self):
        self.assertEqual(self.style.lookup('TButton', 'relief'), 'raised')
        self.assertEqual(self.style.lookup('TButton', 'bordercolor'), theme.TOKENS['control'])

    def test_marks_are_svg_images_sized_by_tk_scaling(self):
        images = theme.images(self.root)
        self.assertTrue({'dot-ok', 'dot-warn', 'dot-error', 'dot-off', 'check-on', 'check-off',
                         'switch-on', 'switch-off'} <= set(images))
        self.assertIs(theme.images(self.root), images)
        scaling = float(self.root.tk.call('tk', 'scaling'))
        self.assertEqual(images['check-on'].height(), round(14 * scaling * 72 / 96))
        self.assertGreater(images['switch-on'].width(), images['switch-on'].height())

    def test_checkbuttons_draw_the_theme_check_marks(self):
        elements = str(self.style.layout('TCheckbutton'))
        self.assertIn('Lecturer.Checkbutton.indicator', elements)
        self.assertIn('Lecturer.Switch.indicator', str(self.style.layout('Switch.TCheckbutton')))

    def _mapped(self, style, option, state):
        """The value ``style`` maps ``option`` to for ``state`` (a tuple of state flags)."""
        for entry in self.style.map(style, option):
            *flags, value = entry
            flags = flags[0].split() if len(flags) == 1 and isinstance(flags[0], str) else list(flags)
            if all(flag in state for flag in flags):
                return str(value)
        return str(self.style.lookup(style, option))

    def test_the_keyboard_cursor_row_segments_and_scrollbar_meet_three_to_one(self):
        """resolve-main-window-critique, task 5.1 (critique 2, N3, N4, N31)."""
        field, surface = theme.TOKENS['field'], theme.TOKENS['surface']
        cursor = self._mapped('Treeview', 'background', ('selected', 'focus'))
        self.assertGreaterEqual(theme.contrast_ratio(cursor, field), 3.0)
        self.assertGreaterEqual(theme.contrast_ratio(self._mapped('Treeview', 'foreground', ('selected', 'focus')), cursor), 4.5)
        # Without keyboard focus the selection stays quiet.
        self.assertEqual(self._mapped('Treeview', 'background', ('selected',)), theme.TOKENS['accent_soft'])
        self.assertEqual(self._mapped('Treeview', 'bordercolor', ('focus',)), theme.TOKENS['accent'])
        segment = self._mapped('Segment.TRadiobutton', 'background', ('selected',))
        self.assertGreaterEqual(theme.contrast_ratio(segment, field), 3.0)
        self.assertGreaterEqual(theme.contrast_ratio(self._mapped('Segment.TRadiobutton', 'foreground', ('selected',)), segment), 4.5)
        thumb = self.style.lookup('TScrollbar', 'background')
        self.assertGreaterEqual(theme.contrast_ratio(thumb, self.style.lookup('TScrollbar', 'troughcolor')), 3.0)
        # A disabled primary button no longer looks like a filled button.
        self.assertEqual(self._mapped('Accent.TButton', 'background', ('disabled',)), surface)
        self.assertEqual(self._mapped('Accent.TButton', 'foreground', ('disabled',)), theme.TOKENS['disabled'])

    def test_severity_marks_differ_in_shape_not_only_in_colour(self):
        sources = theme._mark_sources()
        self.assertIn('<polygon', sources['severity-error'][2])
        self.assertIn('<path', sources['severity-warning'][2])
        self.assertNotEqual(sources['severity-error'][2].split()[0], sources['severity-warning'][2].split()[0])

    def test_switching_to_dark_recolours_styles_marks_and_classic_widgets(self):
        """add-dark-colour-scheme, task 2.2."""
        light, dark = theme.PALETTES['light'], theme.PALETTES['dark']
        window = tk.Toplevel(self.root)
        listbox = tk.Listbox(window)
        text = tk.Text(window)
        text.tag_configure('summary', foreground=theme.TOKENS['error'])
        frame = tk.Frame(window, background=theme.TOKENS['field'])
        tree = ttk.Treeview(window)
        tree.tag_configure('state', foreground=theme.TOKENS['muted'])
        menu = tk.Menu(self.root)
        menu.add_command(label='Settings')
        before = str(theme.images(self.root)['check-on'].cget('data'))
        self.assertTrue(theme.use_scheme(self.root, 'dark'))
        self.assertEqual(theme.TOKENS, dark)
        self.assertEqual(self.style.lookup('.', 'background'), dark['surface'])
        self.assertEqual(self.style.lookup('Accent.TButton', 'background'), dark['accent'])
        self.assertEqual(self._mapped('TButton', 'background', ('pressed',)), dark['pressed'])
        self.assertEqual(str(self.root.cget('background')), dark['surface'])
        self.assertEqual(str(listbox.cget('background')), dark['field'])
        self.assertEqual(str(listbox.cget('foreground')), dark['text'])
        self.assertEqual(str(text.cget('background')), dark['field'])
        self.assertEqual(str(text.tag_cget('summary', 'foreground')), dark['error'])
        self.assertEqual(str(frame.cget('background')), dark['field'])
        self.assertEqual(str(tree.tag_configure('state', 'foreground')), dark['muted'])
        self.assertEqual(str(menu.cget('background')), dark['field'])
        self.assertNotEqual(str(theme.images(self.root)['check-on'].cget('data')), before)
        self.assertIn(dark['accent'], str(theme.images(self.root)['check-on'].cget('data')))
        self.assertEqual(light_leftovers(self.root), [])
        # Widgets created later take the dark colours from the option database.
        self.assertEqual(str(tk.Listbox(window).cget('background')), dark['field'])
        self.assertFalse(theme.use_scheme(self.root, 'dark'))
        self.assertTrue(theme.use_scheme(self.root, 'light'))
        self.assertEqual(str(listbox.cget('background')), light['field'])
        self.assertEqual(str(text.tag_cget('summary', 'foreground')), light['error'])

    def test_the_leftover_check_finds_widgets_that_were_not_recoloured(self):
        """Negative control for ``light_leftovers``: without the widget walk, light colours remain."""
        tk.Listbox(self.root)
        with patch.object(theme, '_recolour_widgets', lambda root, recolour: None):
            theme.use_scheme(self.root, 'dark')
        self.assertNotEqual(light_leftovers(self.root), [])

    def test_applying_twice_keeps_one_theme(self):
        again = theme.apply(self.root)
        self.assertEqual(again.theme_use(), 'lecturer')
        self.assertEqual(self.style.theme_names().count('lecturer'), 1)


if __name__ == '__main__':
    unittest.main()
