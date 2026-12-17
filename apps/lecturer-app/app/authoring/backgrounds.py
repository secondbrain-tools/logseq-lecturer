"""Media background roles, resolved before layout and asset acquisition."""
from app.logseq.native import NativeDataError

BACKGROUND_KINDS = frozenset(('slide-background', 'block-background'))
POSITIONS = frozenset(('center', 'top', 'bottom', 'left', 'right',
                       'top-left', 'top-right', 'bottom-left', 'bottom-right'))


def background_media(node, settings, occurrence):
    media = [part for part in node.parts if part.kind.value in ('image', 'video', 'diagram')]
    other = [part for part in node.parts if part.kind.value not in ('image', 'video', 'diagram')
             and (part.kind.value != 'markdown' or part.text.strip())]
    if len(media) != 1 or other or node.children or settings.get('figure.caption') is not None:
        raise NativeDataError('BACKGROUND_SINGLE_MEDIA_REQUIRED', node.source_uuid)
    fit = settings.get('background.fit', 'cover')
    position = settings.get('background.position', 'center')
    opacity = settings.get('background.opacity', 1)
    if fit not in ('cover', 'contain', 'auto'):
        raise NativeDataError('BACKGROUND_SIZE_INVALID', node.source_uuid)
    if position not in POSITIONS:
        raise NativeDataError('BACKGROUND_POSITION_INVALID', node.source_uuid)
    if type(opacity) not in (int, float) or not 0 <= opacity <= 1:
        raise NativeDataError('BACKGROUND_OPACITY_INVALID', node.source_uuid)
    for key in ('background.loop', 'background.autoplay'):
        if key in settings and type(settings[key]) is not bool:
            raise NativeDataError('BACKGROUND_VIDEO_OPTION_INVALID', node.source_uuid)
    part = media[0]
    return dict(sourceUuid=node.source_uuid, anchor=occurrence.anchor,
                assetIdentity=part.asset_identity, kind=part.kind.value,
                fit=fit, position=position, opacity=opacity,
                loop=settings.get('background.loop', True),
                autoplay=settings.get('background.autoplay', True))
