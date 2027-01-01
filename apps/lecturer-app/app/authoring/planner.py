"""Basic target visibility, note routing and stable authored occurrences."""
from dataclasses import replace
from hashlib import sha256
import re
from app.contracts import load_contracts
from app.logseq.decoding import NativeDecoder
from app.logseq.native import NativeDataError,NativeDiagnostic,entity_id
from .browser_layout import plan_browser, validate_url
from .content import ContentParser,mermaid_source
from .sources import read_sources,web_source
from .lexing import lex_content
from .backgrounds import BACKGROUND_KINDS,background_media
from .models import ContentNode,ContentPart,FieldValue,Target,Presence,InvalidField,OccurrenceIdentity,PlannedNode,OutputPlan
from .visibility import title_slide_fallback, visible_in_target
from app.logseq.native_identity import is_property_ident

# Node-level planning errors are collected so one export reports every independent
# problem (suite-foundation: Collect node-level errors during Plan output). These
# codes invalidate the whole snapshot or structure and always stop planning.
FATAL_PLAN_CODES=frozenset({
    'AUTHORING_CONTAINMENT_CYCLE','AUTHORING_DEPTH_LIMIT','AUTHORING_DUPLICATE_SOURCE','AUTHORING_NODE_MISSING',
    'GENERATION_CANCELLED','GENERATION_SUPERSEDED','NATIVE_CANCELLED','NATIVE_PARENT_CYCLE','NATIVE_PARENT_DEPTH',
    'NATIVE_PARENT_MISSING','NATIVE_SESSION_STALE','NESTED_PUBLICATION_UNSUPPORTED','SNAPSHOT_GRAPH_MISMATCH',
    'SNAPSHOT_NODE_LIMIT','SNAPSHOT_TIMEOUT','SNAPSHOT_UNSTABLE',
})
PLAN_ERROR_LIMIT=50

class PlanErrors(NativeDataError):
    """All node-level errors collected while building one target plan."""
    def __init__(self,errors,omitted=0):
        self.errors=tuple(errors);self.omitted=omitted
        super().__init__('PLAN_ERRORS',detail='; '.join(str(e) for e in self.errors)[:2000])

def _recoverable(error,branch):
    return type(error) is NativeDataError and error.code not in FATAL_PLAN_CODES and error.source_uuid in branch

class BasicSettings:
    PATHS=('publication.outputs','visibility','note.outputs','table.outputs','contents.outputs','layout.mode','appearance.view','appearance.tone','background.fit','background.position','background.opacity','background.loop','background.autoplay')
    def __init__(self,target):self.target=Target(target).value;self.fields=load_contracts()['authoring-contract.json']['fields']
    def resolve(self,node,path,default=None):
        specs=[f for f in self.fields if f['path']==path and f['target'] in (self.target,'shared') and node.kind in f['allowedTypes'] and f['semantics']['status'] not in ('retired','derived')]
        specs.sort(key=lambda f:f['target']=='shared')
        for spec in specs:
            local=node.fields.get(spec['key'])
            if isinstance(local,InvalidField):raise NativeDataError(local.code,node.source_uuid,field=spec['key'])
            if local is not None and local.state==Presence.VALUE:return local.value,{'field':spec['key'],'sourceUuid':node.source_uuid,'level':'local-shared' if spec['target']=='shared' else 'local-target'}
        if path=='visibility' and title_slide_fallback(node):
            return 'presentation',{'field':'visibility','sourceUuid':None,'level':'title-slide-fallback'}
        for spec in reversed(specs):
            fallback=spec['semantics']['defaults']['effective']
            if fallback['kind']=='value':return fallback['value'],{'field':spec['key'],'sourceUuid':None,'level':'lecturer'}
            if fallback['kind']=='by-node-kind':return fallback['values'].get(node.kind,fallback['otherwise']),{'field':spec['key'],'sourceUuid':None,'level':'lecturer'}
        return default,{'field':None,'sourceUuid':None,'level':'unset'}
    def value(self,node,path,default=None):return self.resolve(node,path,default)[0]
    def policy(self,node,ancestors):
        return {path:self.value(node,path) for path in ('publication.outputs','visibility','note.outputs','table.outputs','contents.outputs')}
    def __call__(self,node,ancestors):
        resolved={path:self.resolve(node,path) for path in self.PATHS}
        return {**{path:value[0] for path,value in resolved.items()},'__provenance__':{path:value[1] for path,value in resolved.items()}}

def basic_field(node, key):
    value = node.fields.get(key)
    if isinstance(value, InvalidField):
        raise NativeDataError(value.code, node.source_uuid, field=key)
    return value.value if value and value.state == Presence.VALUE else None


def plain_reference_label(title,uuid):
    line=str(title).splitlines()[0] if title else ''
    return ' '.join(re.sub(r'\[\[[0-9a-f-]{36}\]\]','',line,flags=re.I).split())[:160] or uuid

class TargetPlanner:
    def __init__(self,snapshot,*,settings_for=None,parse_content=True,metadata_only=False):
        self.snapshot=snapshot;self.settings_for=settings_for;self.parser=ContentParser(snapshot,metadata_only=metadata_only) if parse_content else None;self.decoder=NativeDecoder(snapshot)
    def plan(self,structure,target):
        target=Target(target);publication=structure.publication;basic=BasicSettings(target);settings_for=self.settings_for or basic
        root_policy=settings_for.policy(publication.root,()) if hasattr(settings_for,'policy') else settings_for(publication.root,())
        enabled=root_policy.get('publication.outputs',('presentation','document'))
        if target.value not in enabled:return OutputPlan(publication,target,(),enabled=False)
        authored={};hidden=set();canonical={};visible=set();backgrounds={};by_uuid={r['uuid']:r for r in self.snapshot.entities.values()}
        def index(node):
            authored[node.source_uuid]=node
            for child in node.children:index(child)
        index(publication.root)
        errors=[];omitted=[0]
        omissions=[]
        def subtree(node):
            found={node.source_uuid}
            for child in node.children:found|=subtree(child)
            return found
        def hide(node):
            hidden.add(node.source_uuid)
            for child in node.children:hide(child)
        browser_keys = {}
        mermaid = {}
        def diagram(source, owner):
            source = source.strip()
            if not source:
                raise NativeDataError('MERMAID_SOURCE_REQUIRED', owner)
            identity = 'mermaid:' + sha256(source.encode()).hexdigest()
            mermaid[identity] = source
            return ContentPart('diagram', 'Mermaid diagram', asset_identity=identity, block=True)

        def renderer_source(node, ancestors):
            lines = []
            for child in node.children:
                hide(child)
                policy = getattr(settings_for, 'policy', settings_for)(child, ancestors)
                if not visible_in_target(policy.get('visibility') or 'show', target.value):
                    continue
                row = by_uuid[child.source_uuid]
                if child.kind != 'block' or child.children or 'link' in row or ':logseq.property.asset/type' in row:
                    raise NativeDataError('MERMAID_CHILD_INVALID', child.source_uuid)
                lines.append(child.title)
            return mermaid_source(lines)

        def build(node,chain,ancestors,parent_layout='flow',nearest_structure=None,in_note=False):
            # Loose, untagged outline branches are not presentation content.
            # Keep ordinary blocks inside slides and notes, and all document content.
            if target==Target.PRESENTATION and nearest_structure in ('publication','chapter') and node.kind=='block' and not in_note and not by_uuid[node.source_uuid].get('tags'):
                hide(node);return None
            if node.kind=='logo':
                # place-logos-in-template-slots: a Logo belongs directly under a Design profile.
                omissions.append(NativeDiagnostic('LOGO_OUTSIDE_DESIGN_PROFILE',node.source_uuid,'warning'))
                hide(node);return None
            if target==Target.DOCUMENT and node.kind in BACKGROUND_KINDS:
                hide(node);return None
            policy=settings_for.policy(node,ancestors) if hasattr(settings_for,'policy') else settings_for(node,ancestors)
            settings=dict(policy);visibility=settings.get('visibility') or 'show'
            allowed=visible_in_target(visibility,target.value)
            if node.kind=='contents' and settings.get('contents.outputs') not in (None,'both',target.value):allowed=False
            if node.kind=='output-note' and target.value not in (settings.get('note.outputs') or ()):allowed=False
            if not allowed:
                if target==Target.DOCUMENT and 'presentation' not in enabled and node.children and title_slide_fallback(node):
                    # generation-notices: the Title Slide default leaves this content out of the only output.
                    level=settings_for(node,ancestors).get('__provenance__',{}).get('visibility',{}).get('level')
                    if level=='title-slide-fallback':omissions.append(NativeDiagnostic('DOCUMENT_TITLE_SLIDE_OMITTED',node.source_uuid,'warning'))
                hide(node);return None
            if node.kind=='app-component' and in_note:
                raise NativeDataError('APP_COMPONENT_IN_NOTE',node.source_uuid)
            # Structural titles already receive a heading from their renderer.
            # Native heading metadata belongs to content, not a nested title.
            parts=self.parser.parts(by_uuid[node.source_uuid],heading=node.kind not in ('publication','chapter','slide',*BACKGROUND_KINDS)) if self.parser else node.parts
            if node.kind=='app-component':parts=()
            elif len(parts) == 1 and parts[0].macro in ('bermaid', 'mermaid'):
                parts = (diagram(renderer_source(node, ancestors+(node,)), node.source_uuid),)
                node = replace(node, children=())
            elif any(p.language and p.language.lower() == 'mermaid' for p in parts):
                parts = tuple(diagram(p.text, node.source_uuid)
                              if p.kind.value == 'code' and p.block and (p.language or '').lower() == 'mermaid'
                              else p for p in parts)
            source=replace(node,parts=parts);settings=dict(settings_for(source,ancestors));has_body=any(p.text.strip() or p.asset_identity or p.target_uuid for p in parts) or bool(node.title.strip())
            if node.kind=='app-component' and target==Target.PRESENTATION:
                for key,path in (('app_component_app_id','appComponent.appId'),('app_component_id','appComponent.id')):
                    field=node.fields.get(key)
                    settings[path]=field.value if getattr(field,'state',None)=='value' else None
            if self.parser and 'figure.caption' in settings:
                raw=by_uuid[node.source_uuid];refs=list(raw.get('refs',()))
                for key,value in raw.items():
                    if is_property_ident(key):
                        for ref in value if isinstance(value,(list,tuple)) else [value]:
                            related=self.snapshot.entities.get(entity_id(ref)) if isinstance(ref,dict) or hasattr(ref,'get') else None
                            if related:refs.extend(related.get('refs',()))
                # The caption of a native asset block is text, not the asset again.
                caption={**{k:v for k,v in raw.items() if not str(k).startswith(':logseq.property.asset/')},'title':str(settings['figure.caption']),'refs':refs,':logseq.property.node/display-type':None,':logseq.property/heading':None}
                settings['__caption_parts__']=self.parser.parts(caption,heading=False)
            if node.kind in BACKGROUND_KINDS:
                if in_note:raise NativeDataError('BACKGROUND_IN_NOTE_UNSUPPORTED',node.source_uuid)
                owner=next((a for a in reversed(ancestors) if a.kind=='slide'),None) if node.kind=='slide-background' else (ancestors[-1] if ancestors else None)
                if owner is None or node.kind=='block-background' and owner.kind in ('publication','chapter','slide','output-note',*BACKGROUND_KINDS):
                    raise NativeDataError('BACKGROUND_TARGET_REQUIRED',node.source_uuid)
                if owner.source_uuid in backgrounds:raise NativeDataError('BACKGROUND_MULTIPLE_PROVIDERS',node.source_uuid)
                occurrence=OccurrenceIdentity(publication.identity,target,node.source_uuid,chain)
                backgrounds[owner.source_uuid]=background_media(source,settings,occurrence)
                canonical[node.source_uuid]=occurrence.anchor;visible.add(node.source_uuid)
                return None
            is_note=in_note or node.kind=='output-note'
            if target==Target.PRESENTATION and nearest_structure in ('publication','chapter') and node.kind not in ('publication','chapter','slide','contents','bibliography') and has_body and not in_note:raise NativeDataError('PRESENTATION_SLIDE_REQUIRED',node.source_uuid)
            layout=settings.get('layout.mode') or 'flow';children=[];notes=[]
            next_structure=node.kind if node.kind in ('publication','chapter','slide') else nearest_structure
            if target == Target.PRESENTATION and node.kind == 'contents' and 'contents.presentation.mode' in settings:
                next_structure = 'slide'
            for child in node.children:
                try:planned=build(child,chain+(child.source_uuid,),ancestors+(node,),layout,next_structure,is_note)
                except NativeDataError as error:
                    # Omit the failing branch and continue; descendants of an
                    # omitted branch add no errors caused only by its omission.
                    if not _recoverable(error,subtree(child)):raise
                    if len(errors)<PLAN_ERROR_LIMIT:errors.append(error)
                    else:omitted[0]+=1
                    continue
                if planned is not None:(notes if child.kind=='output-note' else children).append(planned)
            managed = any(parent.kind == 'browser' for parent in ancestors)
            if target == Target.PRESENTATION:
                if node.kind == 'browser' and (managed or is_note):
                    raise NativeDataError('BROWSER_MEMBER_INVALID', node.source_uuid)
                if (node.kind == 'browser' or managed and node.kind == 'group') and not children:
                    hide(node)
                    return None
            elif node.kind == 'browser-pane':
                # The static output deliberately reads only an authored public URL.
                browser_source = basic_field(node, 'browser_source')
                url = basic_field(node, 'browser_url') if browser_source in (None, 'website') else None
                if url:
                    settings['browser.url'] = validate_url(url, node.source_uuid)
            if node.kind=='app-component' and target==Target.DOCUMENT and not children and not notes:
                hide(node)
                return None
            if node.source_uuid in backgrounds:
                if settings.get('slide.background') is not None:raise NativeDataError('BACKGROUND_MULTIPLE_PROVIDERS',node.source_uuid)
                settings['__background__']=backgrounds[node.source_uuid]
            placeholder=node.kind=='group' and not node.children and not has_body and parent_layout!='flow'
            if node.kind=='group' and not children and not has_body and not notes and not placeholder and '__background__' not in settings:return None
            if node.kind=='table':settings['table.convert']=settings.get('table.outputs') in (None,'both',target.value)
            settings.update(placeholder=placeholder,empty_container=not has_body and not children,is_note=is_note)
            occurrence=OccurrenceIdentity(publication.identity,target,node.source_uuid,chain)
            canonical[node.source_uuid]=occurrence.anchor;visible.add(node.source_uuid)
            planned = PlannedNode(source,occurrence,settings,tuple(children),tuple(notes))
            if target == Target.PRESENTATION and (node.kind == 'browser' or node.kind == 'browser-pane' and not managed):
                slide = next((p.source_uuid for p in reversed(ancestors) if p.kind == 'slide'), None)
                layout = plan_browser(planned, browser_keys, slide)
                planned = replace(planned, settings={**settings, '__browser__':layout})
            return planned
        root=build(publication.root,(publication.identity.publication_uuid,),())
        if errors:raise PlanErrors(errors,omitted[0])
        def external_visible(raw):
            seen=set();current=raw
            while current is not None:
                if current['id'] in seen:raise NativeDataError('REFERENCE_ANCESTRY_CYCLE',raw['uuid'])
                seen.add(current['id']);local=self.decoder.field(current,'visibility')
                if local['state']=='value' and local['value'] not in ('show',target.value):return False
                kinds=self.decoder.kinds(current)
                if 'slide' in kinds:
                    slide_type=self.decoder.field(current,'slide_type')
                    fields={key:FieldValue(value['state'],value.get('value')) for key,value in (('visibility',local),('slide_type',slide_type))}
                    external=ContentNode(current['uuid'],'slide',current.get('title',''),fields=fields)
                    policy=settings_for.policy(external,()) if hasattr(settings_for,'policy') else settings_for(external,())
                    if policy.get('visibility','show') not in ('show',target.value):return False
                if 'output-note' in kinds:
                    outputs=self.decoder.field(current,'note_outputs');values=outputs['value'] if outputs['state']=='value' else ('presentation',)
                    if target.value not in values:return False
                parent=entity_id(current.get('parent'))
                if parent is None:break
                current=self.snapshot.entities.get(parent)
                if current is None:raise NativeDataError('REFERENCE_ANCESTRY_MISSING',raw['uuid'])
            return True
        def references(planned):
            parts=[]
            def resolve_parts(input_parts):
              parts=[]
              for part in input_parts:
                if part.kind.value not in ('reference','citation'):parts.append(part);continue
                uuid=part.target_uuid;raw=by_uuid.get(uuid)
                if raw is None:raise NativeDataError('REFERENCE_MISSING',planned.source.source_uuid)
                if uuid in hidden or uuid not in authored and not external_visible(raw):raise NativeDataError('REFERENCE_HIDDEN',planned.source.source_uuid)
                if uuid in authored and uuid not in canonical:raise NativeDataError('REFERENCE_NOT_RENDERED',planned.source.source_uuid)
                if part.kind.value=='citation':parts.append(part);continue
                label=part.text or plain_reference_label(raw.get('title',''),uuid)
                parts.append(replace(part,text=label,href='#'+canonical[uuid] if uuid in authored else None))
              return tuple(parts)
            parts=resolve_parts(planned.source.parts);settings=dict(planned.settings)
            if '__caption_parts__' in settings:settings['__caption_parts__']=resolve_parts(settings['__caption_parts__'])
            return replace(planned,settings=settings,source=replace(planned.source,parts=parts),children=tuple(references(v) for v in planned.children),notes=tuple(references(v) for v in planned.notes))
        roots=(references(root),) if root is not None else ()
        web_sources={}
        if roots and roots[0].settings.get('sources.enabled',False):
            def web_citations(planned):
                def convert(parts):
                    result=[]
                    for part in parts:
                        tokens=lex_content(part.text) if part.kind.value=='markdown' else ()
                        # Tokenize whole Markdown runs too (canonical callers may
                        # supply them without going through ContentParser).
                        for token in tokens:
                            record=web_source(token,publication.identity.graph_uuid) if token.kind=='link' else None
                            if record is None:
                                result.append(replace(part,text=token.raw))
                            else:
                                uuid=record['identity']['sourceUuid'];web_sources.setdefault(uuid,record)
                                result.append(ContentPart('citation',target_uuid=uuid,source_range=part.source_range))
                        if not tokens:result.append(part)
                    return tuple(result)
                parts=convert(planned.source.parts);settings=dict(planned.settings)
                if '__caption_parts__' in settings:settings['__caption_parts__']=convert(settings['__caption_parts__'])
                return replace(planned,source=replace(planned.source,parts=parts),settings=settings,
                    children=tuple(web_citations(v) for v in planned.children),notes=tuple(web_citations(v) for v in planned.notes))
            roots=tuple(web_citations(v) for v in roots)
        planned_by_uuid={}
        def collect(node):
            planned_by_uuid[node.source.source_uuid]=node
            for child in (*node.children,*node.notes):collect(child)
        for node in roots:collect(node)
        cited=[]
        def citations(node):
            if node.source_uuid not in planned_by_uuid:return
            planned=planned_by_uuid[node.source_uuid]
            for part in (*planned.source.parts,*planned.settings.get('__caption_parts__',())):
                if part.kind.value=='citation' and part.target_uuid not in cited:cited.append(part.target_uuid)
            for child in node.children:citations(child)
        citations(publication.root)
        native_cited=[uuid for uuid in cited if uuid not in web_sources]
        sources={**(read_sources(self.snapshot,native_cited) if native_cited else {}),**web_sources}
        diagnostics=(*(d for d in structure.diagnostics if d.source_uuid in visible),*omissions)
        generated = {'source_records':sources,'citation_order':cited}
        if mermaid:
            generated['mermaid'] = mermaid
        return OutputPlan(publication,target,roots,canonical_occurrences=canonical,generated=generated,diagnostics=diagnostics)
