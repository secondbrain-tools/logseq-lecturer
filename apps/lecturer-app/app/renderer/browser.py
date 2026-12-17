"""BrowserPane values are data; explicit runtime sessions resolve destinations."""
from html import escape
from urllib.parse import urlsplit
from app.logseq.native import NativeDataError

def browser_data(node):
    s=node.settings;url=s.get('browser.url')
    if url and (urlsplit(url).scheme not in ('http','https') or not urlsplit(url).hostname or urlsplit(url).username is not None or urlsplit(url).password is not None or any(ord(c)<32 for c in url)):raise NativeDataError('BROWSER_URL_INVALID',node.source.source_uuid)
    port=s.get('browser.port')
    if port is not None and (type(port)is not int or not 0<port<=65535):raise NativeDataError('BROWSER_PORT_INVALID',node.source.source_uuid)
    return {'sourceUuid':node.source.source_uuid,'url':url,'domainPreset':s.get('browser.domainPreset'),'project':s.get('browser.project',''),'port':port,'icon':s.get('browser.icon','')}

def browser_pane(node,renderer):
    data=browser_data(node);attr=lambda value:escape(str(value),quote=True)
    source=' src="'+attr(data['url'])+'"' if data['url'] else ''
    title=node.source.title or 'Browser'
    view,tone,styles,status=renderer.appearance(node,parent_layout=getattr(renderer,'_browser_parent_layout','flow'))
    return '<div id="'+attr(node.occurrence.anchor)+'" class="pub-node pub-browser-pane pub-view-'+view+' pub-tone-'+tone+'" style="'+attr(';'.join(styles))+'" data-browser-node="'+attr(data['sourceUuid'])+'" data-project="'+attr(data['project'])+'" data-domain="'+attr(data['domainPreset'] or '')+'">'+status+'<div class="pub-browser-label">'+('<span class="pub-browser-icon" aria-hidden="true">'+attr(data['icon'])+'</span> ' if data['icon'] else '')+renderer.body(node)+'</div><iframe class="pub-browser-frame"'+source+' title="'+attr(title)+'" referrerpolicy="no-referrer" loading="lazy"></iframe>'+renderer.children(node)+renderer.notes(node)+'</div>'
