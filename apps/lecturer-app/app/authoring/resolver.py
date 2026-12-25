"""Seven-level field-wise resolution. Ordinary parent local styles never inherit."""
from __future__ import annotations
from dataclasses import dataclass, replace
from collections.abc import Mapping
import json
from app.contracts import load_contracts,immutable
from app.contracts.semantics import normalize
from app.logseq.native import NativeDataError,plain
from .models import FieldValue,InvalidField,Presence,Target
from .boundary import condition_matches
from .visibility import title_slide_fallback

# Block content that is a picture of its own in both outputs, not text (block-type-defaults).
MEDIA_PART_KINDS=frozenset({'image','video','diagram','code','math'})

@dataclass(frozen=True)
class Candidate:
    level:str
    field:str
    source_uuid:str|None
    state:Presence|str
    value:object=None
    error:str|None=None

@dataclass(frozen=True)
class ResolvedSettings:
    values:Mapping
    provenance:Mapping
    inactive:tuple[str,...]
    candidates:Mapping
    controls:Mapping
    def as_plan_settings(self):return {**self.values,'__provenance__':self.provenance,'__controls__':self.controls,'__inactive__':self.inactive,'__validated__':True}

class SettingsResolver:
    def __init__(self,publication,*,target,profile=None,template_defaults=None,lecturer_defaults=None,theme_tokens=()):
        self.theme_tokens=tuple(theme_tokens);self.publication=publication;self.target=Target(target).value;self.profile=profile
        if profile is not None and profile.kind!='design-profile':raise NativeDataError('DESIGN_PROFILE_INVALID',profile.source_uuid)
        for supplied in [template_defaults,lecturer_defaults]:
            if supplied is not None and not isinstance(supplied,Mapping):raise NativeDataError('SETTINGS_DEFAULTS_OBJECT_REQUIRED')
        self.template_defaults={} if template_defaults is None else template_defaults
        self.lecturer_defaults={} if lecturer_defaults is None else lecturer_defaults
        self.contract=load_contracts()['authoring-contract.json'];self.fields={f['key']:f for f in self.contract['fields']};self.types={t['key']:t for t in self.contract['types']};self.levels=tuple(self.contract['resolution'])
        self._root_controls=None
        self._eligible_by_kind = {}
        self._paths = {}
        for spec in self.fields.values():
            if self.target in spec['semantics']['targets']:
                self._paths.setdefault(spec['path'], []).append(spec)
        self._memo = None
        self.reused = 0
        for values in [self.template_defaults,self.lecturer_defaults]:
            if set(values)-set(self.fields):raise NativeDataError('SETTINGS_DEFAULT_FIELD_UNKNOWN')
    def _ancestors(self,kind):
        result={kind};pending=list(self.types[kind]['parents'])
        while pending:
            current=pending.pop()
            if current in result:continue
            result.add(current);pending.extend(self.types[current]['parents'])
        return result
    def _eligible(self,spec,node):return self.target in spec['semantics']['targets'] and node.kind in spec['allowedTypes'] and spec['semantics']['status'] not in ('retired','derived')
    def _eligible_fields(self, node):
        # Field applicability and ordering depend on the target and node kind.
        # Values, inheritance and activation still depend on this occurrence.
        if node.kind not in self._eligible_by_kind:
            paths = {}
            for field in self.fields.values():
                if self._eligible(field, node):
                    paths.setdefault(field['path'], []).append(field)
            self._eligible_by_kind[node.kind] = paths
        return self._eligible_by_kind[node.kind]

    def _local(self,owner,spec,level):
        field=owner.fields.get(spec['key'])
        if field is None:return None
        if isinstance(field,InvalidField):return Candidate(level,spec['key'],owner.source_uuid,'invalid',error=field.code)
        return Candidate(level,spec['key'],owner.source_uuid,field.state,field.value)
    def _provided(self,values,spec,level):
        if spec['key'] not in values:return None
        try:
            raw=plain(values[spec['key']]);validation=spec['constraints'].get('validation')
            if validation in ('json-artifact-list','json-object') and not isinstance(raw,str):raw=json.dumps(raw,ensure_ascii=False,allow_nan=False)
            result=normalize(spec,raw)
        except (ValueError,TypeError) as error:return Candidate(level,spec['key'],None,'invalid',error=str(error))
        return Candidate(level,spec['key'],None,result['state'],immutable(result.get('value')))
    def _type_default_specs(self,node,ancestors,path):
        suffix={'appearance.view':'view','appearance.tone':'tone','layout.mode':'layout'}.get(path)
        if suffix is None:return ()
        kinds=self._ancestors(node.kind)
        family='slide' if node.kind=='slide' else 'table' if node.kind=='table' and suffix=='view' else 'block' if 'block' in kinds else None
        if family is None:return ()
        if family=='block' and suffix in ('view','tone') and not self._text_block(node,ancestors):return ()
        return tuple(self._paths.get(f'defaults.{family}.{suffix}', ()))
    def _text_block(self,node,ancestors):
        """Whether the block takes Default block view and tone (openspec block-type-defaults): it
        lies in no table, and its content is not one picture, video, diagram, code block or display
        formula."""
        if any('table' in self._ancestors(a.kind) for a in ancestors):return False
        parts=[p for p in node.parts if p.kind.value!='markdown' or p.text.strip()]
        return not (len(parts)==1 and parts[0].block and parts[0].kind.value in MEDIA_PART_KINDS)
    def candidates(self,node,ancestors,path):
        specs=self._eligible_fields(node).get(path, ());target_specs=[s for s in specs if s['target']==self.target];shared=[s for s in specs if s['target']=='shared'];ordered=target_specs+shared;result=[]
        def first(items,level,owner=None,values=None):
            for spec in items:
                candidate=self._local(owner,spec,level) if owner is not None else self._provided(values,spec,level)
                if candidate is not None:
                    result.append(candidate)
                    if candidate.state not in ('missing','inherit'):return True
            return False
        first(target_specs,'local-target',owner=node);first(shared,'local-shared',owner=node)
        defaults=self._type_default_specs(node,ancestors,path)
        inherited=[s for s in ordered if s['semantics']['defaultScopes']]
        # Nearest declared type defaults; local View/Tone/Layout fields on an
        # ordinary parent are deliberately not candidates.
        for ancestor in reversed(ancestors):
            if ancestor.kind=='publication':continue
            explicit=[s for s in defaults if ancestor.kind in s['allowedTypes']]
            scoped=[s for s in inherited if ancestor.kind in s['semantics']['defaultScopes'] and ancestor.kind in s['allowedTypes']]
            if first([*explicit,*scoped],'nearest-type-default',owner=ancestor):break
        if node.source_uuid!=self.publication.root.source_uuid:
            root=self.publication.root
            first([*[s for s in defaults if root.kind in s['allowedTypes']],*[s for s in inherited if 'publication' in s['semantics']['defaultScopes'] and root.kind in s['allowedTypes']]],'publication-default',owner=root)
        if self.profile is not None:
            first([*[s for s in defaults if 'design-profile' in s['allowedTypes']],*[s for s in inherited if 'design-profile' in s['semantics']['defaultScopes'] and 'design-profile' in s['allowedTypes']]],'design-profile',owner=self.profile)
        first([*defaults,*ordered],'template',values=self.template_defaults);first([*defaults,*ordered],'lecturer',values=self.lecturer_defaults)
        if path=='visibility' and title_slide_fallback(node):
            result.append(Candidate('title-slide-fallback','visibility',None,'value','presentation'))
        # Frozen export defaults are the final Lecturer fallback. Initial tag
        # values are editor defaults and are never added to this candidate list.
        for spec in [*shared,*target_specs]:
            default=spec['semantics']['defaults']['effective']
            if default['kind']=='by-node-kind':result.append(Candidate('lecturer',spec['key'],None,'value',immutable(default['values'].get(node.kind,default['otherwise']))));break
            if default['kind']=='value':result.append(Candidate('lecturer',spec['key'],None,'value',immutable(default['value'])));break
        return tuple(result)
    @staticmethod
    def _owner(node):
        return (node.source_uuid, node.kind, node.fields) if node is not None else None

    def enable_reuse(self, previous=None):
        # Keep only results visited in this pass. Never extend the prior snapshot.
        root = self.publication.root
        self._context = (self.target, self._owner(root), frozenset(p.kind.value for p in root.parts),
                         self._owner(self.profile),
                         self.template_defaults, self.lecturer_defaults)
        self._previous = previous[1] if previous and previous[0] == self._context else {}
        self._memo = {}

    def resolved_snapshot(self):
        return self._context, self._memo

    def resolve(self,node,ancestors=(),*,content_kinds=None,only_paths=None):
        if self._memo is None:
            return self._resolve(node, ancestors, content_kinds, only_paths)
        kinds = frozenset(content_kinds if content_kinds is not None else (p.kind.value for p in node.parts))
        paths = None if only_paths is None else frozenset(only_paths)
        key = (node.source_uuid, node.kind, kinds, self._text_block(node, ancestors), paths)
        inputs = (node.fields, tuple(self._owner(a) for a in ancestors))
        entry = self._memo.get(key)
        if entry is None and len(self._memo) >= 2048:
            return self._resolve(node, ancestors, kinds, paths)
        entry = entry or self._previous.get(key)
        if entry is not None and entry[0] == inputs:
            if key not in self._memo:
                self.reused += 1
            self._memo[key] = entry
            return entry[1]
        result = self._resolve(node, ancestors, kinds, paths)
        self._memo[key] = (inputs, result)
        return result

    def _resolve(self, node, ancestors, content_kinds, only_paths):
        paths = self._eligible_fields(node)
        if only_paths is not None:
            paths = [path for path in paths if path in only_paths]
        candidates={path:self.candidates(node,ancestors,path) for path in paths};winning={};values={};provenance={}
        for path,items in candidates.items():
            selected=next((c for c in items if c.state not in ('missing','inherit')),None)
            if selected is not None:winning[path]=selected;values[path]=selected.value
        # Every field key aliases its effective path after target precedence;
        # activation must not accidentally consult a shadowed shared value.
        controls={key:values[spec['path']] for key,spec in self.fields.items() if self.target in spec['semantics']['targets'] and spec['path'] in values}
        context_controls={}
        if node.source_uuid!=self.publication.root.source_uuid and node.kind!='design-profile' and only_paths is None:
            if self._root_controls is None:self._root_controls=self.resolve(self.publication.root).controls
            context_controls=dict(self._root_controls)
            controls={**context_controls,**controls}
        kinds=set(content_kinds if content_kinds is not None else (p.kind.value for p in node.parts))
        inactive=[];effective={}
        # Retired chapter overview values (contents.chapter.*) are never eligible,
        # so they take no part in the Chapter-start selection (refine-content-ribbons).
        placed_mode = winning.get('contents.presentation.mode') if self.target == 'presentation' else None
        for path,chosen in winning.items():
            spec=self.fields[chosen.field];semantics=spec['semantics']
            if semantics['assignment'].get('kind')=='spacing':continue
            active=condition_matches(semantics['activation'],controls) and (not semantics['contentKinds'] or bool(set(semantics['contentKinds'])&kinds))
            if placed_mode is not None and path in ('contents.scope', 'contents.depth', 'contents.highlight'):
                active = False
            if node.kind=='table' and values.get('table.outputs') not in (None,'both',self.target) and (path=='appearance.view' or path.startswith('table.') and path!='table.outputs'):active=False
            if active and chosen.state!='invalid' and spec.get('choices'):
                selected=chosen.value if spec['cardinality']=='many' else [chosen.value]
                active=all(condition_matches(choice['activation'],controls) for choice in spec['choices'] if choice['key'] in selected)
            if not active:inactive.append(path);continue
            if chosen.state=='invalid':raise NativeDataError(chosen.error,node.source_uuid,field=chosen.field,target=self.target)
            # View kinds are a semantic constraint, independent of disclosure.
            if path=='appearance.view' and spec.get('choices'):
                choice=next((c for c in spec['choices'] if c['key']==chosen.value),None)
                if choice is not None and choice.get('kinds') and ('table' if node.kind=='table' else 'content') not in choice['kinds']:raise NativeDataError('VIEW_KIND_MISMATCH',node.source_uuid,field=chosen.field,target=self.target)
            effective[path]=chosen.value;provenance[path]=immutable({'field':chosen.field,'sourceUuid':chosen.source_uuid,'level':chosen.level})
        # Spacing is resolved per side at each precedence level, so a local
        # shorthand beats a lower-level explicit side.
        from .styling import resolve_box
        for box in ('margin','padding'):
            sides,sources=resolve_box(candidates,self.levels,box)
            for side,value in sides.items():
                path=f'box.{box}.{side}';effective[path]=value;provenance[path]=immutable(sources[side])
        # Omitted controls cannot activate a dependent field on a later stage.
        controls={key:value for key,value in controls.items() if self.fields[key]['path'] in effective or key in context_controls}
        return ResolvedSettings(immutable(effective),immutable(provenance),tuple(inactive),immutable(candidates),immutable(controls))
    def theme(self,families=None):
        from .styling import theme_values
        # Theme fields belong to the profile rather than content nodes.
        if self.profile is not None:return theme_values(self.resolve(self.profile).values,self.theme_tokens,families)
        values={}
        for spec in self.fields.values():
            if not spec['path'].startswith('theme.'):continue
            for source,level in [(self.template_defaults,'template'),(self.lecturer_defaults,'lecturer')]:
                candidate=self._provided(source,spec,level)
                if candidate is None or candidate.state in ('missing','inherit'):continue
                if candidate.state=='invalid':raise NativeDataError(candidate.error,field=spec['key'],target=self.target)
                values[spec['path']]=candidate.value;break
        return theme_values(values,self.theme_tokens,families)
    def policy(self,node,ancestors):
        return self.resolve(node,ancestors,only_paths={'publication.outputs','visibility','note.outputs','table.outputs','contents.outputs'}).as_plan_settings()
    def __call__(self,node,ancestors):
        settings = self.resolve(node,ancestors).as_plan_settings()
        if self.target == 'presentation':
            chapter_mode = settings.get('contents.chapterStart.mode')
            chapter_start = node.kind == 'chapter' and chapter_mode not in (None, 'off')
            standalone = (node.kind == 'contents' and 'contents.presentation.mode' in settings
                          and not any(owner.kind == 'slide' for owner in ancestors))
            if chapter_start or standalone:
                slide = replace(node, kind='slide', fields={})
                settings['transition.effect'] = self.resolve(
                    slide, ancestors, only_paths=('transition.effect',)
                ).values['transition.effect']
        return settings
