"""Native composition objects only; select artifacts before their design defaults."""
from collections.abc import Mapping
from dataclasses import dataclass
import re
from app.contracts import load_contracts
from app.logseq.native import NativeDataError
from app.authoring.models import FieldValue,InvalidField,Presence
from .catalog import TemplateCatalog
from .models import ArtifactType,AssetMode,PageHeaderSelection,ResolvedComposition,TemplateDefaults

class TemplateArchitectureError(ValueError):pass
class TemplateValidationError(TemplateArchitectureError):pass
class CodedValidationError(TemplateValidationError):
 """A manifest declaration that cannot be used; the code is the diagnostic's."""
 def __init__(self,code,params,*names):
  self.code,self.params=code,dict(params);super().__init__(code+': '+' / '.join(names))
class ThemeTokenError(CodedValidationError):
 """A Theme token that a Template or a Theme declares or sets wrongly."""
class FontDeclarationInvalid(CodedValidationError):
 """A font declaration of the wrong shape (ship-fonts-with-themes)."""
class UnknownArtifactError(TemplateArchitectureError):
 def __init__(self,artifact_type,artifact_id,available=()):
  self.artifact_type,self.artifact_id,self.available=artifact_type,artifact_id,tuple(available)
  self.code,self.params='ARTIFACT_UNKNOWN',{'type':artifact_type,'id':artifact_id};super().__init__('ARTIFACT_UNKNOWN: '+artifact_type+' '+artifact_id)
GlobalDefaults=TemplateDefaults

def _unique(items):return tuple(dict.fromkeys(items))
def _ids(items):
 if items is None:return None
 if not isinstance(items,(tuple,list)) or any(not isinstance(v,str) or not re.fullmatch(r'[a-z0-9][a-z0-9._-]*',v) for v in items) or len(set(items))!=len(items):raise TemplateValidationError('COMPOSITION_EXACT_ID_LIST_REQUIRED')
 return tuple(items)
def _selection(selection):
 if selection is None:return PageHeaderSelection()
 if not isinstance(selection,PageHeaderSelection):raise TemplateValidationError('NATIVE_COMPOSITION_OBJECT_REQUIRED')
 for name in ['template','preset','theme']:
  value=getattr(selection,name)
  if value is not None and (not isinstance(value,str) or not re.fullmatch(r'[a-z0-9][a-z0-9._-]*',value)):raise TemplateValidationError('COMPOSITION_EXACT_ID_REQUIRED')
 for name in ['apps','plugins','runtimes','plugins_add','plugins_remove','runtimes_add','runtimes_remove']:
  if name.endswith(('_add','_remove')) and getattr(selection,name) is None:raise TemplateValidationError('COMPOSITION_LIST_OPERATION_REQUIRED')
  _ids(getattr(selection,name))
 if selection.asset_mode is not None:AssetMode(selection.asset_mode)
 return PageHeaderSelection(theme=selection.theme,template=selection.template,preset=selection.preset,apps=_ids(selection.apps),plugins=_ids(selection.plugins),runtimes=_ids(selection.runtimes),plugins_add=_ids(selection.plugins_add),plugins_remove=_ids(selection.plugins_remove),runtimes_add=_ids(selection.runtimes_add),runtimes_remove=_ids(selection.runtimes_remove),asset_mode=AssetMode(selection.asset_mode) if selection.asset_mode is not None else None)

def native_selection(node):
 if node.kind not in ('publication','design-profile'):raise NativeDataError('COMPOSITION_OWNER_INVALID',node.source_uuid)
 names={'composition.preset':'preset','composition.template_id':'template','composition.theme_id':'theme','composition.apps':'apps','composition.plugins':'plugins','composition.runtimes':'runtimes','composition.plugins_add':'plugins_add','composition.plugins_remove':'plugins_remove','composition.runtimes_add':'runtimes_add','composition.runtimes_remove':'runtimes_remove','composition.assetMode':'asset_mode'}
 values={}
 for spec in load_contracts()['authoring-contract.json']['fields']:
  name=names.get(spec['path'])
  if name is None:continue
  local=node.fields.get(spec['key'])
  if isinstance(local,InvalidField):raise NativeDataError(local.code,node.source_uuid,field=spec['key'])
  if local is not None and local.state==Presence.VALUE:values[name]=local.value
 return _selection(PageHeaderSelection(**values))

class TemplateCompositionResolver:
 def __init__(self,catalog:TemplateCatalog,defaults=None,*,reuse_selections=False):
  self.catalog=catalog;self.defaults=defaults or TemplateDefaults()
  self._selections = {} if reuse_selections else None
 def _require(self,id,type):
  try:return self.catalog.require_exact(id,type)
  except KeyError:raise UnknownArtifactError(type.value,id,self.catalog.list_ids(type)) from None
 def _theme_chain(self, theme_id, template, target):
  chain = []
  seen = set()
  while theme_id is not None:
   if theme_id in seen:
    raise TemplateValidationError('THEME_INHERITANCE_CYCLE: ' + ' -> '.join([*(theme.id for theme in chain), theme_id]))
   seen.add(theme_id)
   theme = self._require(theme_id, ArtifactType.THEME)
   if not template.appearance_interface or theme.appearance_interface != template.appearance_interface:
    raise TemplateValidationError(f'THEME_INCOMPATIBLE: {theme.id} / {template.id}')
   if target and target not in theme.outputs:
    raise TemplateValidationError(f'THEME_TARGET_UNSUPPORTED: {theme.id} / {target}')
   if theme.manifest_path is None or theme.source != theme.manifest_path.parent or (theme.resources and theme.include_paths is None):
    raise TemplateValidationError(f'THEME_RESOURCE_DECLARATION_INVALID: {theme.id}')
   chain.append(theme)
   theme_id = theme.extends
  return tuple(reversed(chain))

 def _theme_tokens(self,template,themes,requested_output,diagnostics):
  from app.authoring.styling import ResolvedToken,TokenError,token_declarations,token_value
  try:declarations={d.name:d for d in token_declarations(template.theme_tokens,template.outputs)}
  except TokenError as error:
   raise ThemeTokenError('TEMPLATE_TOKEN_DECLARATION_INVALID',{'template':template.id,'token':str(error)},template.id,str(error)) from None
  values={};suppliers={}
  for theme in themes:  # Base theme first, so that a derived Theme replaces its value.
   tokens=theme.tokens
   if tokens is None:continue
   if not isinstance(tokens,Mapping):raise ThemeTokenError('THEME_TOKEN_INVALID',{'theme':theme.id,'token':'tokens','source':'the theme "'+theme.id+'"'},theme.id,'tokens')
   for name,raw in tokens.items():
    declaration=declarations.get(name)
    if declaration is None:diagnostics.append(f'THEME_TOKEN_UNKNOWN: {theme.id} / {name} / {template.id}');continue
    try:values[name]=token_value(declaration.type,raw).css;suppliers[name]=theme.id
    except TokenError:raise ThemeTokenError('THEME_TOKEN_INVALID',{'theme':theme.id,'token':name,'source':'the theme "'+theme.id+'"'},theme.id,name) from None
  return tuple(ResolvedToken(d.name,d.type,values.get(d.name,d.default),suppliers.get(d.name) if d.type=='image' else None) for d in declarations.values() if requested_output is None or requested_output in d.outputs)
 def _font_declarations(self,template,themes):
  """The winning declaration per family: Template first, then each Theme from the Base theme on."""
  from app.authoring.styling import FontDeclarationError,font_declarations
  winners={}
  for artifact,prefix in [(template,'')]+[(theme,'themes/'+theme.id+'/') for theme in themes]:
   try:found=font_declarations(artifact.fonts,artifact.include_paths,artifact.id,prefix)
   except FontDeclarationError as error:
    raise FontDeclarationInvalid('FONT_DECLARATION_INVALID',{'artifact':artifact.id,'family':str(error)},artifact.id,str(error)) from None
   for declaration in found:winners[declaration.family]=declaration
  return tuple(winners.values())
 def resolve_native(self,publication,*,profile=None,request=None,fallback_preset=None,requested_output=None):
  pointer=publication.root.fields.get('design_profile')
  if isinstance(pointer,InvalidField):raise NativeDataError(pointer.code,publication.root.source_uuid,field='design_profile')
  if pointer is not None and pointer.state==Presence.VALUE:
   if profile is None or profile.kind!='design-profile' or pointer.value['uuid']!=profile.source_uuid:raise NativeDataError('DESIGN_PROFILE_INVALID',publication.root.source_uuid)
  elif profile is not None:raise NativeDataError('DESIGN_PROFILE_REFERENCE_REQUIRED',publication.root.source_uuid)
  local = native_selection(publication.root)
  design = native_selection(profile) if profile else None
  # The monitor owns this resolver's lifetime. Keep one validated selection
  # per target, independent of slide membership and authored text.
  if self._selections is not None:
   request = _selection(request)
   key = (local, design, request, fallback_preset)
   prior = self._selections.get(requested_output)
   if prior is not None and prior[0] == key:
    return prior[1]
  result = self.resolve(local,profile=design,request=request,fallback_preset=fallback_preset,requested_output=requested_output)
  if self._selections is not None:
   self._selections[requested_output] = (key, result)
  return result
 def resolve(self,selection=None,*,profile=None,request=None,fallback_preset=None,requested_output=None):
  local,profile,request=map(_selection,(selection,profile,request));provenance={};diagnostics=[]
  if requested_output not in (None,'presentation','document'):raise TemplateValidationError('COMPOSITION_TARGET_INVALID')
  def choose(name,fallback=None):
   for level,layer in [('local-target',request),('local-shared',local),('design-profile',profile)]:
    value=getattr(layer,name)
    if value is not None:provenance[name]=level;return value
   provenance[name]='lecturer';return fallback
  preset_id=choose('preset',fallback_preset);preset=self._require(preset_id,ArtifactType.PRESET) if preset_id is not None else None
  preset_template=preset.preset.template if preset and preset.preset else None
  template_id=choose('template',preset_template or self.defaults.template)
  if provenance['template']=='lecturer' and preset_template:
   provenance['template']='template';provenance['template_source_artifact']=preset.id
  if not template_id:raise TemplateValidationError('COMPOSITION_TEMPLATE_REQUIRED')
  template=self._require(template_id,ArtifactType.TEMPLATE)
  if requested_output and requested_output not in template.outputs:raise TemplateValidationError('TEMPLATE_TARGET_UNSUPPORTED')
  def apply(base,name,layers):
   result=_unique(base)
   for level,layer in layers:
    replacement=getattr(layer,name)
    if replacement is not None:result=_ids(replacement);provenance[name]=level
    add=getattr(layer,name+'_add',());remove=getattr(layer,name+'_remove',())
    result=tuple(v for v in _unique((*result,*_ids(add))) if v not in _ids(remove))
   return result
  layers=[('design-profile',profile),('local-shared',local),('local-target',request)]
  apps_base=(*self.defaults.apps,*template.defaults.apps,*(preset.preset.apps if preset and preset.preset else ()))
  apps=tuple(self._require(id,ArtifactType.APP) for id in apply(apps_base,'apps',layers))
  def list_artifacts(name,type):
   base=(*getattr(self.defaults,name),*getattr(template.defaults,name),*(id for app in apps for id in getattr(app.defaults,name)))
   if preset and preset.preset:
    base=tuple(v for v in _unique((*base,*getattr(preset.preset,name+'_add'))) if v not in getattr(preset.preset,name+'_remove'))
   ids=apply(base,name,layers)
   return tuple(self._require(id,type) for id in ids)
  plugins=list_artifacts('plugins',ArtifactType.PLUGIN);runtimes=list_artifacts('runtimes',ArtifactType.RUNTIME)
  mode=choose('asset_mode',preset.preset.asset_mode if preset and preset.preset and preset.preset.asset_mode is not None else template.defaults.asset_mode if template.defaults.asset_mode is not None else self.defaults.asset_mode)
  mode=AssetMode(mode)
  if provenance['asset_mode']=='lecturer':
   if preset and preset.preset and preset.preset.asset_mode is not None:provenance['asset_mode']='template';provenance['asset_mode_source_artifact']=preset.id
   elif template.defaults.asset_mode is not None:provenance['asset_mode']='template';provenance['asset_mode_source_artifact']=template.id
  all_artifacts=(template,*apps,*plugins,*runtimes);ids={m.id for m in all_artifacts}
  for manifest in all_artifacts:
   for dependency in manifest.dependencies:
    if dependency not in ids:raise TemplateValidationError('COMPOSITION_DEPENDENCY_MISSING: '+manifest.id+' -> '+dependency)
  # Fail cycles rather than relying on mount/file order to hide them.
  graph={m.id:tuple(m.dependencies) for m in all_artifacts};visited=set()
  def visit(id,ancestors):
   if id in ancestors:raise TemplateValidationError('COMPOSITION_DEPENDENCY_CYCLE')
   if id in visited:return
   for dependency in graph.get(id,()):visit(dependency,ancestors|{id})
   visited.add(id)
  for id in graph:visit(id,set())
  # generation-notices: an artifact that does not apply to the output is left out. Only one
  # that the selection for this output requested is reported; defaults and shared choices
  # serve the outputs they apply to.
  requested_ids={id for name in ('apps','plugins','runtimes','plugins_add','runtimes_add') for id in (getattr(request,name,None) or ())}
  def applies(manifest):
   valid=requested_output is None or requested_output in manifest.outputs and not (requested_output=='document' and manifest.is_presentation_runtime)
   if not valid and manifest.id in requested_ids:diagnostics.append('ARTIFACT_TARGET_INAPPLICABLE: '+manifest.id)
   return valid
  apps=tuple(m for m in apps if applies(m));plugins=tuple(m for m in plugins if applies(m));runtimes=tuple(m for m in runtimes if applies(m))
  authoring_defaults={**template.authoring_defaults,**(preset.authoring_defaults if preset else {})}
  themes = self._theme_chain(choose('theme', template.default_theme), template, requested_output)
  fields={f['key']:f for f in load_contracts()['authoring-contract.json']['fields']}
  title_slide_style_fallback=None
  for theme in themes:
   for key, value in theme.authoring_defaults.items():
    if key == 'title_slide_style':
     if requested_output == 'document':
      continue
     if key not in fields:
      # Catalog styles work independently of the optional native editing field.
      if value not in ('plain', 'banner'):
       raise TemplateValidationError(f'THEME_DEFAULT_FIELD_INVALID: {theme.id} / {key}')
      title_slide_style_fallback=value
      continue
    elif key not in fields or not fields[key]['path'].startswith('theme.'):
     raise TemplateValidationError(f'THEME_DEFAULT_FIELD_INVALID: {theme.id} / {key}')
    authoring_defaults[key] = value
  for key in authoring_defaults:
   if key not in fields:raise TemplateValidationError('TEMPLATE_DEFAULT_FIELD_UNKNOWN: '+key)
   path=fields[key]['path']
   if path.startswith(('composition.','source.')) or path in ('publication.profile','publication.outputs'):raise TemplateValidationError('TEMPLATE_DEFAULT_SELECTION_OR_DATA_FORBIDDEN: '+key)
  from .native_resources import core_artifact,font_artifact
  theme_tokens=self._theme_tokens(template,themes,requested_output,diagnostics)
  return ResolvedComposition(template,apps,plugins,runtimes,preset,mode,tuple(diagnostics),requested_output,authoring_defaults,provenance,(core_artifact(requested_output),font_artifact()),themes,title_slide_style_fallback=title_slide_style_fallback,theme_tokens=theme_tokens,font_declarations=self._font_declarations(template,themes))
