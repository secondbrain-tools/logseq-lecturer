"""Chromium print projection for SVG HTML labels unsupported by Typst."""
import base64
import math
from pathlib import Path
import re
import shutil
import xml.etree.ElementTree as ET
from app.logseq.native import NativeDataError
from .diagrams import safe_svg


def has_html_labels(data):
    root = safe_svg(data)
    for element in root.iter():
        if element.tag.split('}')[-1] == 'foreignObject':
            return True
        if element.tag.split('}')[-1] == 'image':
            href = element.get('href', '')
            if href.startswith('data:image/svg+xml;base64,') and has_html_labels(base64.b64decode(href.split(',', 1)[1])):
                return True
    return False


def chromium_tool(configured, run, **options):
    candidates = [str(configured)] if configured else ['google-chrome', 'chromium', 'chromium-browser', 'google-chrome-stable', 'msedge']
    for candidate in candidates:
        executable = shutil.which(candidate)
        if executable:
            path = Path(executable).resolve()
            return path, run([str(path), '--version'], **options).strip()
    raise NativeDataError('SVG_PDF_CHROMIUM_UNAVAILABLE')


def render_svg_pdf(data, output, executable, run, **options):
    root = safe_svg(data)
    def pixels(value):
        match = re.fullmatch(r'\s*(\d+(?:\.\d+)?)(?:px)?\s*', value or '')
        return float(match[1]) if match else None
    width, height = pixels(root.get('width')), pixels(root.get('height'))
    if width is None or height is None:
        try:
            _, _, width, height = map(float, root.get('viewBox', '').replace(',', ' ').split())
        except ValueError as error:
            raise NativeDataError('SVG_PDF_DIMENSIONS_INVALID') from error
    if not all(math.isfinite(v) and 0 < v <= 16384 for v in (width, height)):
        raise NativeDataError('SVG_PDF_DIMENSIONS_INVALID')
    # An SVG image document preserves XML namespaces, switch/foreignObject
    # semantics, and vector paths. CSP prevents the print wrapper loading URLs.
    payload = base64.b64encode(ET.tostring(root, encoding='utf-8')).decode('ascii')
    html = output.parent / 'print.html'
    html.write_text('<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'">'
        + f'<style>@page{{size:{width}px {height}px;margin:0}}html,body{{margin:0;width:{width}px;height:{height}px}}img{{display:block;width:100%;height:100%}}*{{-webkit-print-color-adjust:exact}}</style>'
        + '<img src="data:image/svg+xml;base64,' + payload + '">', encoding='utf-8')
    profile = output.parent / 'chromium-profile'
    try:
        run([str(executable), '--headless', '--disable-gpu', '--disable-dev-shm-usage', '--disable-extensions', '--disable-background-networking', '--no-pdf-header-footer', '--no-first-run', '--no-default-browser-check', '--user-data-dir='+str(profile), '--print-to-pdf='+str(output), html.as_uri()], **options)
        if not output.is_file() or not output.read_bytes().startswith(b'%PDF-'):
            raise NativeDataError('SVG_PDF_OUTPUT_INVALID')
    finally:
        html.unlink(missing_ok=True)
        shutil.rmtree(profile, ignore_errors=True)
