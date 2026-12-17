/** Read host theme tokens; apply only to the plugin panel, not to graph content.
 * Theme hooks are public SDK APIs. Host DOM/token access is a guarded desktop
 * compatibility adapter. Arbitrary theme stylesheets/fonts are NOT injected.
 */
import {COLOR_TOKENS} from '../config/appearance.js';
export function firstToken(names, read, supports = () => true) {
  for (const entry of names) {
    const hsl = entry.startsWith('hsl:');
    const raw = String(read(hsl ? entry.slice(4) : entry) || '').trim();
    if (!raw || /^(initial|inherit|unset|revert)$/.test(raw)) continue;
    const value = hsl ? `hsl(${raw})` : raw;
    if (supports(value)) return value;
  }
  return '';
}
export function themeMode(root, body, preferred) {
  for (const node of [root,body]) {
    const mode = node?.getAttribute?.('data-theme');
    if (mode === 'light' || mode === 'dark') return mode;
    if (node?.classList?.contains('dark') || node?.classList?.contains('dark-theme')) return 'dark';
    if (node?.classList?.contains('light-theme') || node?.classList?.contains('white-theme')) return 'light';
  }
  return preferred === 'dark' ? 'dark' : 'light';
}
export function readHostTheme(doc, preferred = 'light') {
  if (!doc?.documentElement || !doc.defaultView) return null;
  const win = doc.defaultView, root = doc.documentElement;
  const sample = doc.querySelector('#main-content-container, .cp__sidebar-main-content, .theme-wrapper') || doc.body || root;
  const base = win.getComputedStyle(root), surface = win.getComputedStyle(sample);
  const read = key => String(surface.getPropertyValue(key)||'').trim() || String(base.getPropertyValue(key)||'').trim();
  const supports = color => !win.CSS?.supports || win.CSS.supports('color',color);
  const vars = {};
  for (const [name,names] of Object.entries(COLOR_TOKENS)) {
    const value = firstToken(names,read,supports); if(value) vars[`--ll-ui-${name}`] = value;
  }
  vars['--ll-ui-font'] = read('--ls-font-family') || surface.fontFamily || 'system-ui, sans-serif';
  const size = base.fontSize; if (/^\d+(\.\d+)?px$/.test(size)) vars['--ll-ui-root-size'] = size;
  const radius = read('--ls-border-radius-low') || read('--radius');
  if (radius && (!win.CSS?.supports || win.CSS.supports('border-radius',radius))) vars['--ll-ui-radius'] = radius;
  return {mode:themeMode(root,doc.body,preferred),vars};
}
export class ThemeBridge {
  constructor({sdk, targetDocument, hostDocument, onStatus = () => {}}) {
    this.sdk=sdk;this.targetDoc=targetDocument;this.onStatus=onStatus;this.off=[];this.observers=[];this.saved=new Map();this.disposed=false;
    try {this.host=hostDocument??targetDocument.defaultView.parent.document;} catch {this.host=null;}
    // Standalone fixture shares a document. Keep its host tokens untouched.
    this.target=this.host===targetDocument?(targetDocument.getElementById('app')||targetDocument.documentElement):targetDocument.documentElement;
    this.originalMode=this.target.getAttribute('data-ll-theme');this.originalScheme=this.target.style.colorScheme;
    this.preferred=targetDocument.defaultView?.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light';
  }
  start() {
    const hook = name => {try {const off=this.sdk?.App?.[name]?.(event=>{if(event?.mode)this.preferred=event.mode;this.schedule();});if(typeof off==='function')this.off.push(off);else off?.catch?.(()=>{});}catch{}};
    hook('onThemeModeChanged');hook('onThemeChanged');
    try {Promise.resolve(this.sdk?.App?.getUserConfigs?.()).then(c=>{if(!this.disposed&&c?.preferredThemeMode){this.preferred=c.preferredThemeMode;this.schedule();}}).catch(()=>{});}catch{}
    if (this.host) {
      const Observer=this.host.defaultView.MutationObserver;
      const attrs=new Observer(()=>this.schedule());
      for(const n of [this.host.documentElement,this.host.body])if(n)attrs.observe(n,{attributes:true,attributeFilter:['class','style','data-theme','data-color','data-font','data-font-global']});
      const head=new Observer(()=>this.schedule());if(this.host.head)head.observe(this.host.head,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['href','media','disabled']});
      this.observers.push(attrs,head);
      this.load=()=>this.schedule();this.host.addEventListener('load',this.load,true);
    }
    this.refresh();
  }
  schedule(){if(!this.disposed&&!this.timer)this.timer=setTimeout(()=>{this.timer=null;this.refresh();},60);}
  refresh() {
    if(this.disposed)return;
    let snapshot;
    try {snapshot=readHostTheme(this.host,this.preferred);}catch{}
    if(!snapshot)snapshot={mode:this.preferred,vars:{}};
    const signature=JSON.stringify(snapshot);if(signature===this.signature)return;this.signature=signature;
    for(const key of new Set([...this.saved.keys(),...Object.keys(snapshot.vars)])) {
      if(!this.saved.has(key))this.saved.set(key,{value:this.target.style.getPropertyValue(key),priority:this.target.style.getPropertyPriority(key)});
      if(snapshot.vars[key])this.target.style.setProperty(key,snapshot.vars[key]);else this.target.style.removeProperty(key);
    }
    this.target.dataset.llTheme=snapshot.mode;this.target.style.colorScheme=snapshot.mode;
    this.onStatus(this.host?'Appearance follows the current Logseq theme.':'Host theme tokens unavailable; using an accessible light/dark fallback.');
  }
  dispose(){this.disposed=true;clearTimeout(this.timer);for(const o of this.observers)o.disconnect();for(const f of this.off){try{f();}catch{}}
    if(this.host&&this.load)this.host.removeEventListener('load',this.load,true);
    for(const [key,old]of this.saved)old.value?this.target.style.setProperty(key,old.value,old.priority):this.target.style.removeProperty(key);
    if(this.originalMode==null)this.target.removeAttribute('data-ll-theme');else this.target.setAttribute('data-ll-theme',this.originalMode);
    this.target.style.colorScheme=this.originalScheme;
  }
}
