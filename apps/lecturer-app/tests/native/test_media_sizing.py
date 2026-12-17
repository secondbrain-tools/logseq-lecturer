"""Presentation Media size: markup, validation and document independence.

Behavior: openspec media-sizing and slide-content-fitting (unify-media-sizing design).
"""
import re

import pytest
from html_fixture import node, plan
from app.authoring.models import ContentPart
from app.logseq.native import NativeDataError
from app.renderer.presentation import PresentationRenderer
from app.renderer.typst_renderer import DocumentRenderer

MEDIA = {'owned-image': {'url': 'image.png', 'path': 'image.png'}}


def image(key='photo', kind='image', **fields):
    return node(key, fields=fields, parts=[ContentPart(kind, 'Photo', asset_identity='owned-image')])


def html(*children, **slide_fields):
    return PresentationRenderer(media=MEDIA).render(plan([node('slide', 'slide', fields=slide_fields, children=children)])).html


def media_tag(markup):
    return re.search(r'<(?:img|video)[^>]*>', markup).group(0)


def style(tag):
    return dict(d.split(':', 1) for d in re.search(r'style="([^"]*)"', tag).group(1).split(';') if d)


def test_unset_size_is_fit_to_slide_at_the_template_preferred_height():
    tag = media_tag(html(image()))
    assert 'data-pub-media-size="fit"' in tag
    s = style(tag)
    # The frame follows the picture: no stretched full-width frame, no hidden cap.
    assert s['height'] == 'var(--pub-media-preferred-height,500px)' and s['width'] == 'auto'
    assert s['max-width'] == '100%' and s['max-height'] == 'none' and s['object-fit'] == 'contain'


@pytest.mark.parametrize('size', ['fit', 'fill'])
def test_adjustable_sizes_declare_their_mode_preferred_and_minimum_height(size):
    tag = media_tag(html(image(presentation_media_size=size, presentation_media_preferred_height='12em', presentation_media_min_height='6em')))
    assert f'data-pub-media-size="{size}"' in tag and 'data-pub-min-height="6em"' in tag
    assert style(tag)['height'] == '12em'


def test_fixed_size_uses_the_output_dimensions_and_takes_no_part_in_fitting():
    one = media_tag(html(image(presentation_media_size='fixed', presentation_media_width='400px')))
    assert 'data-pub-media-size' not in one
    assert style(one)['width'] == '400px' and style(one)['height'] == 'auto' and style(one)['object-fit'] == 'contain'
    both = media_tag(html(image(presentation_media_size='fixed', presentation_media_width='600px', presentation_media_height='300px', media_fit='cover')))
    assert style(both)['width'] == '600px' and style(both)['height'] == '300px' and style(both)['object-fit'] == 'cover'


def test_cropping_has_no_effect_without_a_complete_fixed_frame():
    for fields in ({'media_fit': 'cover'}, {'presentation_media_size': 'fixed', 'presentation_media_width': '600px', 'media_fit': 'cover'}):
        assert style(media_tag(html(image(**fields))))['object-fit'] == 'contain', fields


def test_dimensions_are_ignored_unless_the_size_is_fixed():
    tag = media_tag(html(image(presentation_media_width='400px', presentation_media_height='300px')))
    assert style(tag)['width'] == 'auto' and 'data-pub-media-size="fit"' in tag


def test_original_size_uses_the_file_size_within_the_column():
    tag = media_tag(html(image(presentation_media_size='original')))
    assert 'data-pub-media-size' not in tag
    assert style(tag)['width'] == 'auto' and style(tag)['height'] == 'auto' and style(tag)['max-width'] == '100%'


def test_video_carries_the_size_attributes():
    tag = media_tag(html(image(kind='video', presentation_media_size='fill')))
    assert tag.startswith('<video') and 'data-pub-media-size="fill"' in tag


def test_each_block_keeps_its_own_size():
    # Media fields do not inherit from the Slide; an unset block uses Fit to slide.
    markup = html(image(presentation_media_size='original'), image('second'), presentation_media_size='fill')
    tags = re.findall(r'<img[^>]*>', markup)
    assert 'data-pub-media-size' not in tags[0] and 'data-pub-media-size="fit"' in tags[1]


@pytest.mark.parametrize(('fields', 'code'), [
    ({'presentation_media_size': 'stretch'}, 'MEDIA_SIZE_INVALID'),
    ({'presentation_media_preferred_height': '5 apples'}, 'MEDIA_PREFERRED_HEIGHT_INVALID'),
    ({'presentation_media_min_height': '5 apples'}, 'MEDIA_MIN_HEIGHT_INVALID'),
    ({'presentation_media_size': 'fixed', 'presentation_media_width': 'wide'}, 'MEDIA_WIDTH_INVALID'),
])
def test_invalid_values_fail_at_the_content_node(fields, code):
    source = image(**fields)
    with pytest.raises(NativeDataError, match=code) as error:
        html(source)
    assert source.source_uuid in str(error.value.args)


def test_presentation_values_do_not_reach_the_document():
    def source(**fields):
        return DocumentRenderer(media=MEDIA).render(plan([image(**fields)], target='document')).source
    assert source(presentation_media_size='fill', presentation_media_preferred_height='12em', presentation_media_min_height='6em') == source()


def test_native_values_reach_the_settings_through_the_resolver():
    p = plan([node('slide', 'slide', children=[image(presentation_media_size='fill', presentation_media_min_height='6em')])])
    settings = p.roots[0].children[0].children[0].settings
    assert settings['media.size'] == 'fill' and settings['media.minHeight'] == '6em'
    d = plan([image(presentation_media_size='fill', document_media_size='original')], target='document')
    assert d.roots[0].children[0].settings['media.size'] == 'original'


# Document Media size, compiled by the real Typst compiler (media-sizing).
from types import SimpleNamespace

from PIL import Image

from app.compiler import compile_document


def document_frame(tmp_path, size, **settings):
    """Compile one medium on a page with a 160 mm × 240 mm body; return its frame in mm."""
    Image.new('RGB', size, '#174457').save(tmp_path/'picture.png')
    source = SimpleNamespace(settings=settings, source=SimpleNamespace(source_uuid='image-node'))
    snippet = DocumentRenderer(media=MEDIA).media_size(source, 'picture.png', 'Picture')
    (tmp_path/'main.typ').write_text('#set page(width:200mm,height:280mm,margin:20mm)\n' + snippet + '\n')
    svg = compile_document(tmp_path/'main.typ', root=tmp_path, format='svg').decode()
    match = re.search(r'<image[^>]*\bwidth="([\d.]+)"[^>]*\bheight="([\d.]+)"', svg)
    scale = 25.4/72  # Typst SVG units are points.
    return float(match.group(1))*scale, float(match.group(2))*scale


def test_text_width_limits_a_tall_image_to_half_the_body_height(tmp_path):
    width, height = document_frame(tmp_path, (350, 572))
    assert abs(height - 120) < 0.5 and abs(width - 120*350/572) < 0.5


def test_text_width_uses_the_column_for_a_landscape_image(tmp_path):
    width, height = document_frame(tmp_path, (2000, 1000))
    assert abs(width - 160) < 0.5 and abs(height - 80) < 0.5


def test_document_maximum_height_and_other_sizes(tmp_path):
    assert abs(document_frame(tmp_path, (350, 572), **{'media.maxHeight': '60mm'})[1] - 60) < 0.5
    assert abs(document_frame(tmp_path, (350, 572), **{'media.maxHeight': '25%'})[1] - 60) < 0.5
    width, height = document_frame(tmp_path, (3000, 1000), **{'media.size': 'original'})
    assert abs(width - 160) < 0.5
    width, height = document_frame(tmp_path, (1200, 900), **{'media.size': 'fixed', 'media.width': '60mm'})
    assert abs(width - 60) < 0.5 and abs(height - 45) < 0.5


@pytest.mark.parametrize(('settings', 'code'), [
    ({'media.size': 'stretch'}, 'MEDIA_SIZE_INVALID'),
    ({'media.maxHeight': 'tall'}, 'MEDIA_MAX_HEIGHT_INVALID'),
])
def test_invalid_document_values_fail_at_the_content_node(settings, code):
    source = SimpleNamespace(settings=settings, source=SimpleNamespace(source_uuid='image-node'))
    with pytest.raises(NativeDataError, match=code):
        DocumentRenderer(media=MEDIA).media_size(source, 'picture.png', 'Picture')


def test_document_cropping_applies_only_to_a_complete_fixed_frame():
    def snippet(**settings):
        node = SimpleNamespace(settings=settings, source=SimpleNamespace(source_uuid='image-node'))
        return DocumentRenderer(media=MEDIA).media_size(node, 'picture.png', 'Picture')
    assert 'fit:"cover"' in snippet(**{'media.size': 'fixed', 'media.width': '60mm', 'media.height': '30mm', 'media.fit': 'cover'})
    assert 'fit:"contain"' in snippet(**{'media.size': 'fixed', 'media.width': '60mm', 'media.fit': 'cover'})
