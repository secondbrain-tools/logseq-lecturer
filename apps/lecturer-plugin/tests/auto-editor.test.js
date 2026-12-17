import test from 'node:test';import assert from 'node:assert/strict';
import {initialOutlineMode,mayAutoCollapse} from '../src/auto-editor.js';
const clean=()=>({mode:'edit',dirty:false,saving:false,error:false,pinned:false,model:{}});
test('Automatic starts as Minimal; a tag event, not the initial scan, opens it',()=>{assert.equal(initialOutlineMode('auto'),'minimal');assert.equal(initialOutlineMode('minimal'),'minimal');assert.equal(initialOutlineMode('edit'),'edit');});
test('leaving a clean automatic form allows collapse; staying in its fields or menus does not',()=>{assert.ok(mayAutoCollapse(clean()));assert.equal(mayAutoCollapse(clean(),{inside:true}),false);assert.equal(mayAutoCollapse(clean(),{auxiliary:true}),false);});
test('drafts, saving, errors, type conflicts and pinned editors always remain open',()=>{for(const key of ['dirty','saving','error','pinned'])assert.equal(mayAutoCollapse({...clean(),[key]:true}),false);assert.equal(mayAutoCollapse({...clean(),model:{conflict:'Conflict'}}),false);});
test('manual modes and compact forms do not collapse as an automatic edit',()=>{assert.equal(mayAutoCollapse(clean(),{automatic:false}),false);assert.equal(mayAutoCollapse({...clean(),mode:'minimal'}),false);});
