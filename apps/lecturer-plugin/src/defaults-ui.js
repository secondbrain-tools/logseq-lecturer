import {labelWithGlyph} from './property-glyph.js';
import {appendPropertyHelp} from './property-help.js';
/** Framework-free editor for graph-scoped start values. No graph write on render. */
import {inheritedPropertyKeys} from './model.js';
import {orderedFields,availableChoices} from './field-ui.js';
import {configurableDefault,resolvedDefaults,validateDefaultValue} from './default-settings.js';
const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n;};
export class DefaultsUI {
  constructor({schema,service,gateway,onMessage,onSaved}){Object.assign(this,{schema,service,gateway,onMessage,onSaved});this.inputs=[];this.draft={};this.token=null;this.dirty=false;}
  async load({discard=false}={}) {
    const token=await this.gateway.graphToken();
    if(this.dirty&&!discard&&token===this.token){this.status('Unsaved start values are retained. Save or reload them explicitly.');return;}
    if(this.dirty&&token!==this.token)this.onMessage('Unsaved start-value preferences were not applied: the graph changed.');
    this.token=token;this.draft=this.service.get(token);this.dirty=false;
    const select=document.getElementById('defaults-tag'),selected=select.value||'publication';select.replaceChildren();
    // Group content types by family (the name before the first dot) so related types stay together.
    const groups=new Map();
    for(const t of this.schema.tags.filter(t=>!t.abstract&&!t.legacy&&inheritedPropertyKeys(this.schema,[t.key]).some(k=>configurableDefault(this.schema.properties.find(p=>p.key===k))))){
      const family=t.name.includes('.')?t.name.split('.')[0]:'Content';
      if(!groups.has(family))groups.set(family,[]);groups.get(family).push(t);
    }
    for(const [family,tags]of groups){
      const group=document.createElement('optgroup');group.label=family;
      for(const t of tags)group.append(new Option(t.name,t.key));select.append(group);
    }
    select.value=selected;this.render();this.applyFilter();this.status('Settings apply to this graph on this plugin installation. Existing content is not backfilled.');
  }
  status(text){const node=document.getElementById('defaults-status');node.textContent=text;node.hidden=false;node.classList.remove('failed');}
  collect(){
    if(!this.tag)return;
    const fields={};
    for(const {spec,mode,read}of this.inputs) {
      if(mode.value==='source')continue;
      const value=mode.value==='none'?null:read();validateDefaultValue(spec,value);fields[spec.key]=value;
    }
    if(Object.keys(fields).length)this.draft[this.tag]=fields;else delete this.draft[this.tag];
  }
  render(){
    const root=document.getElementById('defaults-fields');root.replaceChildren();this.inputs=[];
    this.tag=document.getElementById('defaults-tag').value;
    const effective=resolvedDefaults(this.schema,[this.tag],this.draft);
    const sourcePrefs=structuredClone(this.draft);delete sourcePrefs[this.tag];
    const inherited=resolvedDefaults(this.schema,[this.tag],sourcePrefs);
    for(const spec of orderedFields(this.schema,inheritedPropertyKeys(this.schema,[this.tag])).filter(configurableDefault)) {
      const row=el('div');row.className='default-row';row.dataset.defaultField=spec.key;
      const label=el('label'),mode=el('select');labelWithGlyph(label,spec,spec.label);mode.id='default-mode-'+spec.key;label.htmlFor=mode.id;
      mode.setAttribute('aria-label',`${spec.label} default policy`);
      for(const [value,text]of [['source','Use configured / inherited start value'],['none','No start value'],['value','Custom start value']])mode.append(new Option(text,value));
      const own=this.draft[this.tag]??{};mode.value=Object.hasOwn(own,spec.key)?own[spec.key]===null?'none':'value':'source';
      const values=el('div');values.className='default-value';let input,read;
      const value=effective.get(spec.key)?.value;
      if(spec.choices){
        input=el('select');input.multiple=spec.cardinality==='many';if(!input.multiple)input.append(new Option('Choose...',''));
        const context=Object.fromEntries([...effective].map(([key,v])=>[key,v.value]));context.block_type=this.tag;
        for(const c of availableChoices(spec,context,value)){const o=new Option(c.label,c.key);o.selected=Array.isArray(value)?value.includes(c.key):value===c.key;input.append(o);}
        read=()=>input.multiple?[...input.selectedOptions].map(o=>o.value):input.value;
      }else if(spec.type==='checkbox'){
        input=el('select');input.append(new Option('Choose...',''),new Option('Yes','true'),new Option('No','false'));input.value=value==null?'':String(value);
        read=()=>{if(!input.value)throw new Error(`Choose Yes or No for ${spec.label}.`);return input.value==='true';};
      }else{
        input=el(spec.ui?.multiline?'textarea':'input');if(!spec.ui?.multiline)input.type=spec.type==='number'?'number':spec.type==='date'?'date':spec.type==='url'?'url':'text';input.value=value??'';
        if(spec.type==='number'){input.step=spec.integer?'1':'any';if(spec.min!=null)input.min=spec.min;if(spec.max!=null)input.max=spec.max;}
        read=()=>{if(spec.type==='number'){if(!input.value.trim())throw new Error(`Enter a number for ${spec.label}.`);return Number(input.value);}return input.value;};
      }
      input.id='default-value-'+spec.key;input.setAttribute('aria-label',`${spec.label} start value`);values.append(input);
      appendPropertyHelp(row,spec,{value,control:input,anchor:mode});
      const hint=el('p');hint.className='muted';const inheritedValue=inherited.get(spec.key)?.value;
      const format=v=>v==null?'none':Array.isArray(v)?v.map(format).join(' + '):spec.choices?.find(c=>c.key===v)?.label??String(v);
      hint.textContent=`Configured / inherited: ${format(inheritedValue)}. ${spec.nativeDefaultChoice?'An explicit value also updates the native default. The configured/inherited policy preserves an existing custom native default.':''}`;
      const show=()=>{values.hidden=mode.value!=='value';};show();
      mode.addEventListener('change',()=>{show();this.dirty=true;this.status('Unsaved start-value preferences.');});
      input.addEventListener('input',()=>{this.dirty=true;this.status('Unsaved start-value preferences.');});input.addEventListener('change',()=>{this.dirty=true;});
      row.append(label,mode,values,hint);root.append(row);this.inputs.push({spec,mode,read,row});
      mode.addEventListener('change',()=>this.applyFilter());
    }
  }
  /** Optionally show only fields whose policy differs from the configured / inherited start value. */
  filter(onlySet){this.onlySet=Boolean(onlySet);this.applyFilter();}
  applyFilter(){
    let shown=0;
    for(const {mode,row}of this.inputs){const hide=Boolean(this.onlySet)&&mode.value==='source';row.hidden=hide;if(!hide)shown++;}
    const empty=document.getElementById('defaults-empty');
    if(empty)empty.hidden=!(this.onlySet&&shown===0);
  }
  changeTag(previous){try{this.collect();this.render();this.applyFilter();}catch(error){document.getElementById('defaults-tag').value=previous;throw error;}}
  async save(){this.collect();if(!this.token)throw new Error('Open Start values first.');await this.service.save(this.token,this.draft);this.dirty=false;await this.onSaved?.();this.status('Saved. New tags use these start values; existing content remains unchanged.');}
}
