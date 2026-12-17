import {GLYPHS} from '../config/glyphs.js';
export function glyphName(spec){return spec?.ui?.glyph===false?null:Object.hasOwn(GLYPHS,spec?.ui?.glyph)?spec.ui.glyph:'property';}
export function glyph(doc,name) {
  const key=Object.hasOwn(GLYPHS,name)?name:'property';
  const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
  for(const [k,v]of Object.entries({viewBox:'0 0 24 24',width:'16',height:'16',fill:'none',stroke:'currentColor','stroke-width':'1.6','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false',class:'ll-property-glyph','data-ll-glyph':key}))svg.setAttribute(k,v);
  for(const d of GLYPHS[key]){const p=doc.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',d);svg.append(p);}return svg;
}
export function propertyGlyph(doc,spec){const name=glyphName(spec);return name?glyph(doc,name):null;}
export function labelWithGlyph(label,spec,text){const doc=label.ownerDocument,svg=propertyGlyph(doc,spec);label.replaceChildren();label.classList.add('ll-property-label');if(svg)label.append(svg);const value=doc.createElement('span');value.textContent=text;label.append(value);return label;}
