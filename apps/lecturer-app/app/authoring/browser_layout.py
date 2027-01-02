"""Plan visible Browser entries. Live placements and private bindings stay separate."""
from pathlib import PurePosixPath, PureWindowsPath
from ipaddress import IPv4Address, IPv6Address
import math
import re
from urllib.parse import urlsplit

from app.logseq.native import NativeDataError
from .projects import reference


def valid_host(host):
    if '%' in host:
        return False
    if ':' in host:
        IPv6Address(host)
        return True
    ascii_host = host.encode('idna').decode('ascii').removesuffix('.')
    # Browsers interpret hosts ending in a numeric label as IPv4 addresses.
    if re.fullmatch(r'(?:[0-9]+|0[xX][0-9a-fA-F]*)', ascii_host.split('.')[-1]):
        IPv4Address(ascii_host)
        return True
    return bool(re.fullmatch(r'[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*',ascii_host))


def validate_url(url, owner):
    try:
        parts = urlsplit(url)
        if (parts.scheme in ('http', 'https') and parts.hostname and parts.username is None
                and ('[' not in parts.netloc or re.fullmatch(r'\[[^]]+\](?::[0-9]*)?',parts.netloc))
                and parts.port != 0 and not re.search(r'[\s\\\x00-\x1f\x7f]', url)
                and valid_host(parts.hostname)):
            return url
    except (ValueError, TypeError, UnicodeError):
        pass
    raise NativeDataError('BROWSER_URL_INVALID', owner, field='browser_url')


def validate_project(project, owner):
    if (not project or PureWindowsPath(project).anchor or '..' in PurePosixPath(project).parts
            or '\\' in project or any(ord(char) < 32 for char in project)):
        raise NativeDataError('BROWSER_PROJECT_INVALID', owner, field='project_directory')
    return project


def browser_data(node):
    """Private specification. An explicit source ignores stale values from other modes."""
    s, owner = node.settings, node.source.source_uuid
    source = s.get('browser.source')
    url = s.get('browser.url') if source in (None, 'website') else None
    port = s.get('browser.port') if source in (None, 'preview') else None
    domain = s.get('browser.domainPreset') if source in (None, 'preview') else None
    project = s.get('browser.project', '') if source in (None, 'code-server') else ''
    service = s.get('browser.service') if source == 'service' else None
    if source == 'service' and (not isinstance(service,str) or not re.fullmatch('[a-z0-9_-]+',service)):
        raise NativeDataError('BROWSER_SERVICE_INVALID',owner,field='browser_service')
    if url:
        validate_url(url, owner)
    if port is not None and (type(port) is not int or not 0 < port <= 65535):
        raise NativeDataError('BROWSER_PORT_INVALID', owner, field='port')
    named = reference(s, owner)
    if named:
        project = ''
    elif source == 'code-server':
        validate_project(project, owner)
    elif source and not (url or port or domain or service):
        field = 'browser_url' if source == 'website' else 'port'
        raise NativeDataError('BROWSER_DESTINATION_REQUIRED', owner, field=field)
    return dict(sourceUuid=owner, source=source, service=service, url=url, port=port, domainPreset=domain,
                project=project, icon=s.get('browser.icon', ''), **named)


def split(node, ids):
    s = node.settings
    mode = s.get('layout.mode')
    origin = s.get('__provenance__', {}).get('layout.mode', {}).get('level')
    if not mode or origin and not origin.startswith('local'):
        mode = 'columns'
    if mode not in ('columns', 'rows'):
        raise NativeDataError('BROWSER_LAYOUT_INVALID', node.source.source_uuid, field='slide_layout')
    raw = s.get('layout.' + mode)
    ratio = s.get('layout.ratio')
    if raw:
        items = raw.split(':') if ':' in raw else raw.split()
        weights = [float(v) for item in items if (v := item.strip().removesuffix('fr'))
                   and re.fullmatch(r'\d+(?:\.\d+)?', v)]
        valid = len(items) == len(weights)
    else:
        weights = {'one-two': [1, 2], 'two-one': [2, 1]}.get(ratio, [1] * len(ids))
        valid = ratio != 'custom'
    if not valid or len(weights) != len(ids) or min(weights) <= 0 or not math.isfinite(sum(weights)):
        raise NativeDataError('BROWSER_TRACKS_INVALID', node.source.source_uuid,
                              field='column_tracks' if mode == 'columns' else 'row_tracks')
    return ids[0] if len(ids) == 1 else dict(axis=mode, children=ids, weights=weights)


def plan_browser(node, shared=None, slide=None):
    """Return a serializable tree. A tab ID names either a page or a saved subtree."""
    shared = {} if shared is None else shared
    s, owner = node.settings, node.source.source_uuid
    standalone = node.source.kind == 'browser-pane'
    display = s.get('browser.display', 'legacy' if standalone else 'browser')
    size = s.get('browser.size', 'fill')
    height = s.get('browser.height', '') if size == 'custom' else ''
    if size == 'custom':
        match = re.fullmatch(r'(\d+(?:\.\d+)?|\.\d+)(px|pt|pc|mm|cm|in|em|rem|%)', height)
        if not match or float(match[1]) <= 0:
            raise NativeDataError('BROWSER_HEIGHT_INVALID', owner, field='browser_height')
    entries, tabs, shown, locks = {}, [], [], []
    session = s.get('browser.session')

    def entry(item, direct):
        uid, kind = item.source.source_uuid, item.source.kind
        key = item.occurrence.anchor
        record = dict(label=item.source.title.strip() or f'Page {len(entries)+1}')
        entries[key] = record
        if kind == 'group':
            members = [entry(child, False) for child in item.children]
            record.update(tree=split(item, members), count=sum(entries[k]['count'] for k in members))
        elif kind == 'browser-pane':
            data = browser_data(item)
            if not standalone:
                if not any(data[k] for k in ('url','port','domainPreset','source')):
                    raise NativeDataError('BROWSER_DESTINATION_REQUIRED', uid, field='browser_source')
                def static(child):
                    if child.source.kind in ('browser','browser-pane','group','slide','chapter','app-component'):
                        raise NativeDataError('BROWSER_MEMBER_INVALID', child.source.source_uuid)
                    for descendant in child.children:
                        static(descendant)
                for child in item.children:
                    static(child)
            page_key = item.settings.get('browser.pageKey')
            identity = key
            if page_key:
                if not session:
                    raise NativeDataError('BROWSER_SESSION_REQUIRED', uid, field='browser_page_key')
                identity = (session, page_key)
                binding = tuple(data[k] for k in ('source','url','domainPreset','port','project','service')) + (data.get('projectKey'),)
                previous, occurrences = shared.setdefault(identity, (binding, set()))
                if previous != binding or slide in occurrences:
                    raise NativeDataError('BROWSER_PAGE_CONFLICT', uid, field='browser_page_key')
                occurrences.add(slide)
            record.update(count=1, sourceUuid=uid, page=identity, url=data['url'], icon=data['icon'],
                          source=data['source'])
        else:
            raise NativeDataError('BROWSER_MEMBER_INVALID', uid)
        if record['count'] > 3:
            raise NativeDataError('BROWSER_CAPACITY', uid, detail=f"{record['count']} pages")
        if direct:
            tabs.append(key)
            if standalone or item.settings.get('browser.initial') != 'tab':
                shown.append(key)
            if not standalone and item.settings.get('browser.locked'):
                if key not in shown:
                    raise NativeDataError('BROWSER_LOCK_INVALID', uid, field='browser_locked')
                locks.append(key)
        return key

    for item in ((node,) if standalone else node.children):
        entry(item, True)
    count = sum(entries[k]['count'] for k in shown)
    if not 1 <= count <= 3:
        raise NativeDataError('BROWSER_CAPACITY', owner, detail=f'{count} pages')
    if display == 'embed' and (len(tabs) != 1 or count != 1):
        raise NativeDataError('BROWSER_EMBED_INVALID', owner)
    return dict(entries=entries, tabs=tabs, locks=locks, tree=shown[0] if standalone else split(node, shown),
                display=display, size=size, height=height)
