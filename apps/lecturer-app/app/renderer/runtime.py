"""Immutable browser libraries and bootstrap are generation inputs, never open-time edits."""
from importlib import resources
import hashlib,json
from app.logseq.native import NativeDataError

NAMES=('reveal.js','reveal.css','notes.js','MARKED-LICENSE.txt','highlight.js','highlight.css','content-fit.js','browser-layout.js','browser-controller.js','browser-view.js','native-runtime.js','native-runtime.css','native-session.js','libraries.json','REVEAL-LICENSE.txt','HIGHLIGHT-LICENSE.txt')
# Lecturer-owned runtime files; the pinned third-party digests in libraries.json exclude them.
OWNED={'content-fit.js','browser-layout.js','browser-controller.js','browser-view.js','native-runtime.js','native-runtime.css','native-session.js','libraries.json'}

def runtime_resources(bundle=None):
    from .resource_bundle import resource
    root=resources.files('app.renderer').joinpath('resources/runtime') if bundle is None else None
    result={'resources/runtime/'+name:resource(bundle,'resources/runtime/'+name,lambda name=name:root.joinpath(name).read_bytes()) for name in NAMES}
    manifest=json.loads(result['resources/runtime/libraries.json'])
    if manifest['revealVersion']!='5.1.0' or manifest.get('highlightVersion')!='11.9.0' or set(manifest['sha256'])!=set(NAMES)-OWNED:raise NativeDataError('PRESENTATION_RUNTIME_UNQUALIFIED')
    for name,digest in manifest['sha256'].items():
        if name not in ('reveal.js','reveal.css','notes.js','MARKED-LICENSE.txt','highlight.js','highlight.css','REVEAL-LICENSE.txt','HIGHLIGHT-LICENSE.txt') or hashlib.sha256(result.get('resources/runtime/'+name,b'')).hexdigest()!=digest:raise NativeDataError('PRESENTATION_RUNTIME_HASH_MISMATCH')
    return result

def stage_runtime_html(html):
    if html.count('</head>')!=1 or html.count('</body>')!=1:raise NativeDataError('RUNTIME_HTML_BOUNDARY_INVALID')
    html=html.replace('</head>','<link rel="stylesheet" href="resources/runtime/reveal.css"><link rel="stylesheet" href="resources/runtime/highlight.css"><link rel="stylesheet" href="resources/runtime/native-runtime.css"></head>')
    scripts = ['reveal.js','notes.js','native-session.js','content-fit.js']
    if ' data-browser-plan="' in html:
        scripts += ['browser-layout.js','browser-controller.js','browser-view.js']
    scripts.append('native-runtime.js')
    tags = ''.join(f'<script src="resources/runtime/{name}"></script>' for name in scripts)
    return html.replace('</body>', tags + '</body>')
