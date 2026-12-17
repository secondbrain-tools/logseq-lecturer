"""Contract checks for the packaged picker, CSS masks and printed SVG shapes."""
import unittest
from unittest.mock import patch

from scripts import tone_icons


class ToneArtworkTests(unittest.TestCase):
    def test_artwork_is_current(self):
        tone_icons.generate()

    def test_missing_svg_is_detected(self):
        original = tone_icons.Path.exists
        with patch.object(tone_icons.Path, 'exists', lambda p: p.name != 'alert-octagon.svg' and original(p)):
            with self.assertRaisesRegex(SystemExit, 'alert-octagon'):
                tone_icons.generate()

    def test_reject_external_reference_in_geometry(self):
        data = tone_icons.ICONS['exercise']
        with patch.dict(data, paths=['M0 0"/><use href="other.svg']):
            with self.assertRaisesRegex(ValueError, 'Invalid SVG geometry'):
                tone_icons.generate()
