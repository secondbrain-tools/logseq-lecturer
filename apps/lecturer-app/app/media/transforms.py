"""Byte-producing operations for the media derivative cache."""
import os
import shutil
import xml.etree.ElementTree as ET

from PIL import Image

from app.logseq.native import NativeDataError


def transform(kind, source, output, *, run, thumbnail, browser, browser_video,
              ffmpeg, poster_frame, drawio, all_layers):
    if kind == 'image':
        with Image.open(source) as image:
            image = image.convert('RGBA')
            image.thumbnail(thumbnail)
            image.save(output)
    elif kind == 'video':
        if browser_video:
            run([ffmpeg, '-y', '-loglevel', 'error', '-i', str(source), '-map', '0:v:0',
                 '-map', '0:a?', '-sn', '-dn', '-c:v', 'libvpx-vp9', '-deadline', 'realtime',
                 '-cpu-used', '8', '-crf', '32', '-b:v', '0', '-c:a', 'libopus', '-f', 'webm', str(output)])
            if output.stat().st_size < 32:
                raise NativeDataError('VIDEO_DERIVATIVE_INVALID')
        else:
            run([ffmpeg, '-y', '-loglevel', 'error', '-ss', str(poster_frame), '-i', str(source),
                 '-frames:v', '1', str(output)])
            with Image.open(output) as image:
                assert image.width > 0 and image.height > 0
    else:
        if kind == 'svg':
            from .diagrams import safe_svg
            data = ET.tostring(safe_svg(source.read_bytes()), encoding='utf-8')
        elif kind == 'diagram':
            data = _drawio_svg(source, output.parent, drawio, all_layers, run)
        else:
            raise NativeDataError('MEDIA_KIND_UNQUALIFIED')
        if browser:
            from .svg_pdf import render_svg_pdf
            render_svg_pdf(data, output, browser, run)
        else:
            output.write_bytes(data)


def _drawio_svg(source, staging, drawio, all_layers, run):
    from .diagrams import drawio_projection, normalize_drawio_svg
    # Draw.io chooses its format from the filename, even for a PDF destination.
    projected, layers = drawio_projection(source.read_bytes(), all_layers=all_layers)
    drawing = staging / 'source.drawio'
    drawing.write_bytes(projected)
    profile = staging / 'profile'
    profile.mkdir()
    exported = staging / 'diagram.svg'
    run([str(drawio), '--no-sandbox', '--disable-gpu', '--export', '--format', 'svg',
         '--output', str(exported), str(drawing), '--user-data-dir=' + str(profile / 'electron')],
        env={**os.environ, 'HOME': str(profile), 'XDG_CONFIG_HOME': str(profile / 'config'),
             'XDG_CACHE_HOME': str(profile / 'cache')})
    data = normalize_drawio_svg(exported.read_bytes())
    exported.unlink()
    shutil.rmtree(profile)
    drawing.unlink()
    return data
