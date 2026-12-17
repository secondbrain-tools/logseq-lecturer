"""Closed media styles and independent code highlight/pagination grammars."""
import re
from app.authoring.styling import color,convert_length
from app.logseq.native import NativeDataError

def highlight_steps(value,line_count=None):
    if value is None or not str(value).strip():return ()
    result=[]
    for step in str(value).split('|'):
        spans=[]
        for item in step.split(','):
            match=re.fullmatch(r'\s*(\d+)(?:\s*-\s*(\d+))?\s*',item)
            if not match:raise NativeDataError('CODE_HIGHLIGHT_RANGE_INVALID')
            first,last=int(match[1]),int(match[2] or match[1])
            if first<1 or last<first or line_count is not None and last>line_count:raise NativeDataError('CODE_HIGHLIGHT_RANGE_INVALID')
            spans.append((first,last))
        result.append(tuple(spans))
    return tuple(result)

def code_boundaries(value,highlights=None):
    value='true' if value is None else str(value).strip().lower() or 'true'
    if value=='false':return None
    if value=='true':return tuple(sorted({min(first for first,last in step)-1 for step in highlight_steps(highlights)[1:] if min(first for first,last in step)>2}))
    if not re.fullmatch(r'\d+(?:\s*\|\s*\d+)*',value):raise NativeDataError('CODE_BREAK_LINES_INVALID')
    return tuple(sorted({int(v) for v in value.split('|') if int(v)>1}))

def border(value):
    match=re.fullmatch(r'\s*(\S+)\s+(solid|dashed|dotted)\s+(.+?)\s*',str(value))
    if not match:raise NativeDataError('MEDIA_BORDER_INVALID')
    width=convert_length(match[1]);paint=color(match[3])
    if width.typst is None:raise NativeDataError('MEDIA_BORDER_INVALID')
    return width,match[2],paint

def shadow(value):
    match=re.fullmatch(r'\s*((?:-?(?:\d+(?:\.\d*)?|\.\d+)(?:px|pt|mm|cm|in|em|rem)?\s+){2,4})(#[0-9a-fA-F]{3,8}|[a-zA-Z]+|rgba?\([^;{}]+\))\s*',str(value))
    if not match:raise NativeDataError('MEDIA_SHADOW_INVALID')
    lengths=match[1].split()
    return ' '.join(convert_length(v,allow_negative=i!=2).css for i,v in enumerate(lengths))+' '+color(match[2])

BLENDS=frozenset('normal multiply screen overlay darken lighten color-dodge color-burn hard-light soft-light difference exclusion hue saturation color luminosity'.split())

def media_css(settings):
    result=[]
    align=settings.get('media.align','center')
    if align not in ('left','center','right'):raise NativeDataError('MEDIA_ALIGNMENT_INVALID')
    result.extend(['display:block','margin-left:'+('auto' if align in ('center','right') else '0'),'margin-right:'+('auto' if align in ('center','left') else '0')])
    b=settings.get('media.border','none')
    if b=='standard':result.append('border:1px solid #aeb7c2')
    elif b=='custom':
        width,style,paint=border(settings.get('media.borderCustom',''));result.append('border:'+width.css+' '+style+' '+paint)
    elif b!='none':raise NativeDataError('MEDIA_BORDER_INVALID')
    s=settings.get('media.shadow','none')
    if s=='standard':result.append('box-shadow:0 3px 12px #00000033')
    elif s=='custom':result.append('box-shadow:'+shadow(settings.get('media.shadowCustom','')))
    elif s!='none':raise NativeDataError('MEDIA_SHADOW_INVALID')
    blend=settings.get('media.blend','normal')
    if blend not in BLENDS:raise NativeDataError('MEDIA_BLEND_INVALID')
    result.append('mix-blend-mode:'+blend)
    return result
