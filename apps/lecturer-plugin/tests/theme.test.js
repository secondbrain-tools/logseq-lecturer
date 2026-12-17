import test from 'node:test';import assert from 'node:assert/strict';
import {firstToken,themeMode,readHostTheme} from '../src/theme.js';import {COLOR_TOKENS} from '../config/appearance.js';
const read=map=>key=>map[key];
const root=(attrs={},classes=[])=>({getAttribute:key=>attrs[key],classList:{contains:key=>classes.includes(key)}});
test('theme roles prefer current Logseq lx tokens, then legacy ls tokens',()=>{
 assert.equal(firstToken(COLOR_TOKENS.bg,read({'--lx-gray-01':'rgb(1,2,3)','--ls-primary-background-color':'white'})),'rgb(1,2,3)');
 assert.equal(firstToken(COLOR_TOKENS.bg,read({'--ls-primary-background-color':'ivory'})),'ivory');
});
test('shui HSL channels become a complete CSS color, not raw channels',()=>{
 assert.equal(firstToken(COLOR_TOKENS.bg,read({'--background':'220 10% 20%'})),'hsl(220 10% 20%)');
});
test('empty, reset and unsupported tokens fall through safely',()=>{
 assert.equal(firstToken(['a','b','c'],read({a:'initial',b:'bad color',c:'black'}),v=>v==='black'),'black');assert.equal(firstToken(['a'],read({})),'');
});
test('explicit Logseq light theme wins over dark OS/SDK preference',()=>{assert.equal(themeMode(root({'data-theme':'light'}),root({},['dark-theme']),'dark'),'light');});
test('theme mode understands compatibility classes and SDK fallback',()=>{
 assert.equal(themeMode(root({},['dark']),root(),'light'),'dark');assert.equal(themeMode(root(),root({},['white-theme']),'dark'),'light');assert.equal(themeMode(root(),root(),'dark'),'dark');
});
test('theme snapshot copies colors, font family and radius without arbitrary CSS',()=>{
 const style={fontFamily:'Georgia, serif',fontSize:'17px',getPropertyValue:read({'--ls-primary-background-color':'ivory','--ls-border-radius-low':'4px','--ls-font-family':'Georgia','--arbitrary-rule':'display:none'})};
 const r=root({'data-theme':'light'}),body=root();const doc={documentElement:r,body,querySelector:()=>null,defaultView:{getComputedStyle:()=>style,CSS:{supports:()=>true}}};
 const s=readHostTheme(doc);assert.equal(s.vars['--ll-ui-bg'],'ivory');assert.equal(s.vars['--ll-ui-font'],'Georgia');assert.equal(s.vars['--ll-ui-radius'],'4px');assert.equal(s.vars['--arbitrary-rule'],undefined);
});
test('missing host document has a safe nullable snapshot',()=>{assert.equal(readHostTheme(null),null);});
