"""Decorative image/video layers use accepted media, never authored HTML or URLs."""
from app.logseq.native import NativeDataError
from .block_renderer import attr,safe_href


def background_layer(renderer, node, scope):
    background = node.settings.get('__background__')
    if background is None:
        return ''
    asset = renderer.media.get(background['assetIdentity'])
    if asset is None:
        raise NativeDataError('MEDIA_MATERIALIZATION_REQUIRED', background['sourceUuid'])
    url = attr(safe_href(asset['url']))
    position = background['position'].replace('-', ' ')
    style = 'opacity:'+str(background['opacity'])
    media_style = 'object-fit:'+('none' if background['fit']=='auto' else background['fit'])+';object-position:'+position
    if background['kind'] == 'video':
        media = '<video class="pub-background-media" src="'+url+'" muted playsinline preload="metadata" data-background-autoplay="'+str(background['autoplay']).lower()+'"'+(' loop' if background['loop'] else '')+' style="'+attr(media_style)+'" tabindex="-1"></video>'
    else:
        media = '<img class="pub-background-media" src="'+url+'" alt="" style="'+attr(media_style)+'">'
    return '<div id="'+attr(background['anchor'])+'" class="pub-'+scope+'-background pub-media-background" aria-hidden="true" style="'+attr(style)+'">'+media+'</div>'
