"""Stable, typed presentation behavior; static document plans never duplicate steps."""
from dataclasses import dataclass
import math,re
from .models import OccurrenceIdentity
from app.logseq.native import NativeDataError

EFFECTS=frozenset(('fade-in fade-up zoom-in fade-in-then-out fade-out fade-down fade-left fade-right fade-in-then-semi-out grow shrink strike highlight-red highlight-green highlight-blue highlight-current-red highlight-current-green highlight-current-blue semi-fade-out').split())

@dataclass(frozen=True)
class Fragment:
    identity:str
    classes:tuple[str,...]
    index:int|None
    own_content_only:bool

def fragment(node):
    effect=node.settings.get('reveal.effect','immediate')
    if effect=='immediate':return None
    if effect=='custom':
        classes=tuple(str(node.settings.get('reveal.custom','')).split())
        if not classes or any(not re.fullmatch(r'[A-Za-z][A-Za-z0-9_-]{0,63}',c) or c in ('visible','current-fragment') for c in classes):raise NativeDataError('REVEAL_CUSTOM_INVALID',node.source.source_uuid)
    elif effect in EFFECTS:classes=(effect,)
    else:raise NativeDataError('REVEAL_EFFECT_INVALID',node.source.source_uuid)
    index=node.settings.get('reveal.step')
    if index is not None and (type(index)is not int or index<0):raise NativeDataError('REVEAL_INDEX_INVALID',node.source.source_uuid)
    return Fragment(node.occurrence.anchor+':fragment',classes,index,node.settings.get('reveal.children')=='immediately')

@dataclass(frozen=True)
class SequenceStep:
    identity:str
    source_uuid:str
    ordinal:int

@dataclass(frozen=True)
class Sequence:
    mode:str
    steps:tuple[SequenceStep,...]
    automatic:bool
    interval_ms:float|None
    duration_ms:float|None

def sequence(node):
    s=node.settings;mode=s.get('sequence.mode','none')
    if mode not in ('none','slides','overlay'):raise NativeDataError('SEQUENCE_MODE_INVALID',node.source.source_uuid)
    if mode=='none':return None
    def timing(key):
        value=s.get(key)
        if value is not None and (type(value)not in (int,float) or not math.isfinite(value) or value<0):raise NativeDataError('SEQUENCE_TIMING_INVALID',node.source.source_uuid,field=key)
        return value
    steps=[]
    for i,child in enumerate(node.children):
        o=child.occurrence
        identity=OccurrenceIdentity(o.publication,o.target,o.source_uuid,o.placement_chain,'sequence:'+node.source.source_uuid+':'+child.source.source_uuid).anchor
        steps.append(SequenceStep(identity,child.source.source_uuid,i))
    return Sequence(mode,tuple(steps),s.get('sequence.advance','manual')=='automatic',timing('sequence.interval'),timing('sequence.duration') if mode=='overlay' else None)
