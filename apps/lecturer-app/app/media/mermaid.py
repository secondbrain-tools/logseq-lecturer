"""Render snapshot-owned Mermaid source without running Logseq or a browser."""
import os
from pathlib import Path
import re
import shutil
import xml.etree.ElementTree as ET

from app.logseq.native import NativeDataError
from .diagrams import safe_svg


PELE = Path(__file__).with_name('pele.global.js')
# Only the fixed driver and installed bundle are programs. The graph is data.
_RENDER = """
const source = std.loadFile(scriptArgs[0]);
const diagram = pele.render(source, {links: false, images: false, responsive: false});
std.out.puts(diagram.svg);
"""

# Pele 1.6 emits CSS variables even for a standalone SVG. Typst needs literal
# paints; use the same light palette and stronger connectors in both outputs.
_VALUES = {
    'var(--_bg)': '#ffffff', 'var(--_fg)': '#1f2328', 'var(--_m)': '#4b596a',
    'var(--_l)': '#72869b', 'var(--_b)': '#bec5ce', 'var(--_c)': '#0969da',
    'var(--_s)': '#f8f8f9', 'var(--_a)': '#f4f4f4', 'var(--_fm)': 'monospace',
    'var(--_w)': 'bold', 'var(--_hw)': 'bold', 'var(--_tw)': 'bold',
}
_FALLBACK = re.compile(r'var\(--pele-[\w-]+,(#[0-9a-fA-F]{6})\)')
_CLUSTER_MIX = re.compile(r'color-mix\(in srgb,var\(--_a\) ([\d.]+)%,var\(--_bg\)\)')


def _static_svg(root):
    root.attrib.pop('style', None)
    root.set('font-family', 'Liberation Sans, Arial, sans-serif')
    root.set('font-size', '16')
    for element in root.iter():
        # Keep authored styles, and never substitute variables in label text or IDs.
        style = element.get('style', '')
        if style.startswith('rx:var(--_r)'):
            element.set('rx', '4')
            rest = style.removeprefix('rx:var(--_r)').lstrip(';')
            if rest:
                element.set('style', rest)
            else:
                del element.attrib['style']
        for key in ('fill', 'stroke', 'font-family', 'font-weight'):
            value = element.get(key)
            if value in _VALUES:
                if value == 'var(--_l)' and element.get('class') == 'pele-marker':
                    element.set(key, _VALUES['var(--_c)'])
                else:
                    element.set(key, _VALUES[value])
            elif value and (fallback := _FALLBACK.fullmatch(value)):
                element.set(key, fallback[1])
            elif value and (mix := _CLUSTER_MIX.fullmatch(value)):
                # Pele's edge halos blend the cluster grey with the white page.
                grey = round(255 - (255 - 244) * float(mix[1]) / 100)
                element.set(key, '#' + f'{grey:02x}' * 3)
    return ET.tostring(root, encoding='utf-8')


def mermaid_executable(owner, bundled):
    if not PELE.is_file():
        raise NativeDataError('MERMAID_TOOL_UNAVAILABLE', owner)
    if bundled is not None:
        executable = bundled / 'qjs'
        if executable.is_file() and os.access(executable, os.X_OK):
            return executable
    else:
        path = shutil.which('qjs')
        if path:
            return Path(path).absolute()
    raise NativeDataError('MERMAID_TOOL_UNAVAILABLE', owner)


def render_mermaid(source, output, executable, run, owner):
    try:
        svg = run([str(executable), '--memory-limit', '131072', '--stack-size', '4096',
                   '--std', '-I', str(PELE), '-e', _RENDER, str(source)])
        root = safe_svg(svg)
    except NativeDataError as error:
        if error.code == 'GENERATION_CANCELLED':
            raise
        if error.code == 'MEDIA_TOOL_UNAVAILABLE':
            raise NativeDataError('MERMAID_TOOL_UNAVAILABLE', owner) from error
        raise NativeDataError('MERMAID_RENDER_FAILED', owner) from error
    output.write_bytes(_static_svg(root))
