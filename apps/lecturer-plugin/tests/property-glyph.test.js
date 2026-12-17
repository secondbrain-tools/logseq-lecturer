import test from 'node:test';import assert from 'node:assert/strict';
import schema from '../config/schema.js';import {GLYPHS,PROPERTY_GLYPHS} from '../config/glyphs.js';import {glyphName,glyph,labelWithGlyph} from '../src/property-glyph.js';
// Tiny shape-only DOM adapter; actual rendering/accessibility is checked in Chromium.
function doc(){const d={};const make=tag=>({tag,ownerDocument:d,attrs:{},children:[],classes:new Set(),setAttribute(k,v){this.attrs[k]=v;},append(c){this.children.push(c);},replaceChildren(){this.children=[];},classList:{add(...a){this.items=(this.items??[]).concat(a);}}});d.createElement=make;d.createElementNS=(_,t)=>make(t);return d;}
test('every shipped property has an explicit valid glyph including Author and Date',()=>{
 for(const p of schema.properties)assert.ok(Object.hasOwn(GLYPHS,p.ui.glyph),p.key);
 assert.equal(PROPERTY_GLYPHS.author,'user');assert.equal(PROPERTY_GLYPHS.date_mode,'calendar');
});
test('future, unknown and malformed glyph names fall back without HTML evaluation',()=>{
 for(const value of [undefined,'not-installed','<script>','__proto__','toString'])assert.equal(glyphName({ui:{glyph:value}}),'property');
 assert.equal(glyphName({ui:{glyph:false}}),null);
});
test('glyph renderer uses local geometry, currentColor and decorative accessibility',()=>{
 const svg=glyph(doc(),'user');assert.equal(svg.attrs.stroke,'currentColor');assert.equal(svg.attrs.fill,'none');assert.equal(svg.attrs['aria-hidden'],'true');assert.equal(svg.attrs.focusable,'false');
 assert.equal(svg.attrs['data-ll-glyph'],'user');assert.ok(svg.children.length>0);assert.ok(svg.children.every(c=>c.tag==='path'));
});
test('label includes glyph and literal label, not raw HTML or duplicate icon speech',()=>{
 const d=doc(),n=d.createElement('label');labelWithGlyph(n,{ui:{glyph:'user'}},'Author <test>');assert.equal(n.children.length,2);assert.equal(n.children[1].textContent,'Author <test>');assert.equal(n.children[0].attrs['aria-hidden'],'true');
});
test('setting glyph false keeps a readable label',()=>{
 const d=doc(),n=d.createElement('label');labelWithGlyph(n,{ui:{glyph:false}},'Author');assert.equal(n.children.length,1);assert.equal(n.children[0].textContent,'Author');
});
test('glyph path registry contains no external resource or executable markup',()=>{
 for(const paths of Object.values(GLYPHS))for(const p of paths)assert.match(p,/^[MLHVCSQTAZmlhvcsqtaz0-9 .,-]+$/);
});
