"""Direct-child HTML layout plans; no child role or fragment inference."""
from dataclasses import dataclass
import re
from app.logseq.native import NativeDataError
from app.authoring.styling import convert_length

@dataclass(frozen=True)
class HtmlLayout:
    mode: str
    css: str
    diagnostics: tuple[str,...] = ()


def tracks(value):
    """Split tracks outside parentheses, retaining validated CSS as CSS only."""
    text=str(value).strip()
    if re.fullmatch(r'(?:\d+(?:\.\d+)?)(?::\d+(?:\.\d+)?)+',text):
        if any(float(v)<=0 for v in text.split(':')):raise NativeDataError('HTML_TRACKS_INVALID')
        text=' '.join(v+'fr' for v in text.split(':'))
    if not text or len(text)>2048 or re.search(r'[;{}<>"\'\\]',text) or re.search(r'url\s*\(|expression\s*\(|@',text,re.I):
        raise NativeDataError('HTML_TRACKS_INVALID')
    result=[];start=0;depth=0
    for i,char in enumerate(text):
        if char=='(':depth+=1
        elif char==')':
            depth-=1
            if depth<0:raise NativeDataError('HTML_TRACKS_INVALID')
        elif char.isspace() and depth==0:
            if text[start:i].strip():result.append(text[start:i].strip())
            start=i+1
    if depth:raise NativeDataError('HTML_TRACKS_INVALID')
    if text[start:].strip():result.append(text[start:].strip())
    # Arbitrary CSS functions are not accepted. repeat() is deliberately absent
    # so every visible direct child has one explicit, countable track.
    atom=r'(?:0|(?:\d+(?:\.\d*)?|\.\d+)(?:fr|px|pt|pc|mm|cm|in|em|rem|%|vw|vh)|auto|min-content|max-content)'
    for token in result:
        if not re.fullmatch(atom,token,re.I) and not re.fullmatch(r'(?:minmax|fit-content|calc|min|max|clamp)\([\w\s.,%()+*/-]+\)',token,re.I):
            raise NativeDataError('HTML_TRACKS_INVALID',token)
    return tuple(result)


def html_layout(settings, count, *, bounded=False):
    mode=settings.get('layout.mode') or 'flow'
    mode={'split-x':'columns','split-y':'rows'}.get(mode,mode)
    if mode not in ('flow','stack','columns','rows','centered-stack'):
        raise NativeDataError('HTML_LAYOUT_UNKNOWN',mode)
    gap=settings.get('layout.gap') or 'medium'
    gaps={'none':'0','small':'calc(var(--pub-spacing,1rem) * .5)','medium':'var(--pub-spacing,1rem)','large':'calc(var(--pub-spacing,1rem) * 2)'}
    value=convert_length(settings.get('layout.gapCustom','1rem')).css if gap=='custom' else gaps.get(gap)
    if value is None:raise NativeDataError('HTML_GAP_INVALID')
    declarations=['min-width:0','min-height:0'];diagnostics=[]
    if mode=='flow':
        declarations.extend(['display:block',f'--pub-gap:{value}'])
    else:
        declarations.extend(['display:grid',f'gap:{value}'])
        if mode in ('columns','rows') and count:
            explicit=settings.get('layout.columns' if mode=='columns' else 'layout.rows')
            if explicit:
                chosen=tracks(explicit)
                if len(chosen)!=count:
                    diagnostics.append('LAYOUT_TRACK_COUNT_MISMATCH');chosen=('1fr',)*count
            else:
                ratio=settings.get('layout.ratio') or 'equal'
                if ratio=='custom':diagnostics.append('LAYOUT_CUSTOM_TRACKS_REQUIRED')
                chosen={'one-two':('1fr','2fr'),'two-one':('2fr','1fr')}.get(ratio,('1fr',)*count)
                if len(chosen)!=count:
                    diagnostics.append('LAYOUT_TRACK_COUNT_MISMATCH');chosen=('1fr',)*count
            # A growing block has natural row heights; it must never simulate
            # a slide viewport. Portable numeric row weights are recorded only
            # for bounded areas; explicit physical rows still remain bounded.
            if mode=='rows' and not bounded:
                if explicit or settings.get('layout.ratio') not in (None,'equal'):
                    diagnostics.append('HTML_ROWS_NATURAL_FLOW')
                chosen=('auto',)*count
            chosen=tuple('minmax(0,'+token+')' if re.fullmatch(r'[\d.]+fr',token) else token for token in chosen)
            declarations.append('grid-template-'+('columns' if mode=='columns' else 'rows')+':'+ ' '.join(chosen))
            if mode=='rows' and bounded:declarations.append('height:100%')
        elif mode=='centered-stack':
            declarations.extend(['display:flex','flex-direction:column','align-items:center'])
            if bounded:
                position=float(settings.get('layout.position',40))
                if not 0<=position<=100:raise NativeDataError('CENTERED_STACK_POSITION_INVALID')
                declarations.extend([f'--pub-before:{position:g}',f'--pub-after:{100-position:g}'])
            if bounded:declarations.append('height:100%')
        place=settings.get('layout.place') or 'stretch'
        declarations.append('align-items:'+{'start':'start','center':'center','end':'end','stretch':'stretch'}.get(place,'stretch'))
    horizontal=settings.get('layout.halign')
    vertical=settings.get('layout.valign')
    if horizontal in ('left','center','right','stretch'):declarations.append('justify-items:'+{'left':'start','right':'end'}.get(horizontal,horizontal))
    if vertical in ('top','center','bottom','stretch'):declarations.append('align-content:'+{'top':'start','bottom':'end'}.get(vertical,vertical))
    return HtmlLayout(mode,';'.join(declarations),tuple(diagnostics))
