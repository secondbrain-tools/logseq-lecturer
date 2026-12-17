"""Manifest-declared client resources are staged from accepted composition bytes."""
from dataclasses import dataclass
from html import escape
from html.parser import HTMLParser
from pathlib import PurePosixPath
from urllib.parse import urlsplit,unquote,quote
import json,re
from app.logseq.native import NativeDataError

@dataclass(frozen=True)
class StaticComposition:
    head:tuple[str,...]
    body:tuple[str,...]
    requirements:tuple[dict,...]
    def apply(self,html):
        if html.count('</head>')!=1 or html.count('</body>')!=1:raise NativeDataError('COMPOSITION_HTML_BOUNDARY_INVALID')
        return html.replace('</head>',''.join(self.head)+'</head>').replace('</body>',''.join(self.body)+'</body>')

def staged_composition(composition,snapshot,plan=None):
    owned={r.relative_path.as_posix():r for r in snapshot.resources};head=[];body=[];requirements=[]
    def local_path(value):
        value=unquote(value)
        if urlsplit(value).scheme or value.startswith(('/','\\')) or '?' in value or '#' in value:raise NativeDataError('COMPOSITION_CLIENT_PATH_INVALID')
        path=PurePosixPath(value.removeprefix('./'))
        if '..' in path.parts or path.as_posix() not in owned:raise NativeDataError('COMPOSITION_CLIENT_RESOURCE_MISSING',value)
        return path.as_posix()
    def asset(manifest,name):
        path=local_path((PurePosixPath(manifest.output_root or '')/name).as_posix());resource=owned[path]
        if resource.artifact_id!=manifest.id or resource.artifact_type!=manifest.type.value:raise NativeDataError('COMPOSITION_CLIENT_RESOURCE_OWNER_MISMATCH',manifest.id)
        if re.search(rb'\{(?:env\.|runtime:|port\}|host\})',resource.read_bytes()):raise NativeDataError('STATIC_RUNTIME_DYNAMIC_CONFIG_REQUIRED',manifest.id)
        url=escape(quote(path,safe='/._-'),quote=True)
        if path.endswith('.css'):return '<link rel="stylesheet" href="'+url+'">'
        if path.endswith('.js'):return '<script type="module" src="'+url+'"></script>'
        raise NativeDataError('COMPOSITION_CLIENT_ASSET_TYPE_UNSUPPORTED',manifest.id)
    class ValidateRaw(HTMLParser):
        def __init__(self):super().__init__();self.importmap=False
        def handle_starttag(self,tag,attrs):
            attrs=dict(attrs)
            if tag=='script':
                if attrs.get('src'):local_path(attrs['src'])
                self.importmap=attrs.get('type')=='importmap'
            if tag=='link' and attrs.get('href'):local_path(attrs['href'])
        def handle_data(self,data):
            if self.importmap and data.strip():
                mapping=json.loads(data)
                for value in mapping.get('imports',{}).values():local_path(value)
        def handle_endtag(self,tag):
            if tag=='script':self.importmap=False
    for manifest in composition.all_artifacts:
        # These requirements have one native implementation. Loading legacy
        # bootstraps a second time would create competing fragment/viewport state.
        intrinsic=manifest.type.value=='plugin' and manifest.id in ('revealjs','fragment-autoplay','drawio-viewport','browser-mounter')
        requirements.append({'id':manifest.id,'type':manifest.type.value,'provider':'lecturer-native' if intrinsic else 'captured-manifest','process':bool(manifest.start),'tools':sorted(manifest.tools)})
        if intrinsic:continue
        if manifest.type.value=='app' and manifest.mounts:raise NativeDataError('COMPOSITION_NATIVE_APP_MOUNT_UNQUALIFIED',manifest.id)
        if manifest.type.value=='plugin' and not any((manifest.html_head,manifest.html_body_end,manifest.html_head_raw,manifest.html_body_end_raw,manifest.presentation_inject_html)):
            raise NativeDataError('COMPOSITION_PLUGIN_CLIENT_DECLARATION_REQUIRED',manifest.id)
        for values,destination in [(manifest.html_head,head),(manifest.html_body_end,body)]:
            destination.extend(asset(manifest,name) for name in values)
        for values,destination in [(manifest.html_head_raw,head),(manifest.html_body_end_raw,body)]:
            for raw in values:
                if not raw.lstrip().startswith('<'):destination.append(asset(manifest,raw));continue
                if re.search(r'\{(?:env\.|runtime:|port\}|host\})',raw):raise NativeDataError('STATIC_RUNTIME_DYNAMIC_CONFIG_REQUIRED',manifest.id)
                parser=ValidateRaw();parser.feed(raw);destination.append(raw)
        if manifest.presentation_inject_html:
            for raw in manifest.presentation_inject_html:
                if raw not in manifest.html_body_end_raw:body.append(asset(manifest,raw))
    if plan is not None:
        apps = {app.id: app for app in composition.apps}
        entries = {}
        keyboard = {}

        def resolve_placements(node):
            if node.source.kind == 'app-component':
                app_id = node.settings.get('appComponent.appId')
                component_id = node.settings.get('appComponent.id')
                source_uuid = node.source.source_uuid
                if not app_id or not component_id:
                    field = 'app_component_app_id' if not app_id else 'app_component_id'
                    raise NativeDataError('APP_COMPONENT_ID_REQUIRED', source_uuid, field=field)
                app = apps.get(app_id)
                if app is None:
                    raise NativeDataError('APP_COMPONENT_APP_NOT_SELECTED', source_uuid,
                                          field='app_component_app_id', detail=app_id)
                if component_id not in app.component_ids:
                    raise NativeDataError('APP_COMPONENT_UNKNOWN', source_uuid,
                                          field='app_component_id', detail=f'{app_id}/{component_id}')
                if component_id in app.keyboard_component_ids:
                    keyboard.setdefault(app_id, set()).add(component_id)
                if app_id not in entries:
                    try:
                        path = local_path((PurePosixPath(app.output_root or '') / app.component_entry).as_posix())
                        resource = owned[path]
                        if resource.artifact_id != app_id or resource.artifact_type != 'app':
                            raise NativeDataError('COMPOSITION_CLIENT_RESOURCE_OWNER_MISMATCH')
                    except NativeDataError as error:
                        raise NativeDataError(error.code, source_uuid, detail=f'{app_id}/{app.component_entry}') from error
                    entries[app_id] = './' + quote(path, safe='/._-')
            for child in (*node.children, *node.notes):
                resolve_placements(child)

        for root in plan.roots:
            resolve_placements(root)
        def append_config(element_id, values):
            config = json.dumps(values, sort_keys=True).replace('<', '\\u003c')
            head.append(f'<script type="application/json" id="{element_id}">{config}</script>')

        if entries:
            append_config('lecturer-app-components', entries)
        if keyboard:
            append_config('lecturer-component-keyboard', {app: sorted(ids) for app, ids in keyboard.items()})
    return StaticComposition(tuple(dict.fromkeys(head)),tuple(dict.fromkeys(body)),tuple(requirements))
