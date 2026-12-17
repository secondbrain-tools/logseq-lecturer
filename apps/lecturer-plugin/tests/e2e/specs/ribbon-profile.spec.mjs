import {test,expect} from '@playwright/test';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import fs from 'node:fs/promises';
import path from 'node:path';
import {withHost,outputRoot,writeJson} from '../runtime.mjs';
import {initializeGraph,readyHost,call} from '../host.mjs';
import {ensureRibbonSchema} from '../schema-fixture.mjs';
import {showField,choose,fieldSelect} from '../ribbon-ui.mjs';
import definition from '../../../config/schema.js';
import {resolveSchema,entityUuid,entityId,referenceIds,attr} from '../../../src/model.js';
const exec=promisify(execFile);
test('Ribbon DesignProfile procedure assigns, exports and resets local overrides',async()=>{
 // Native schema preparation plus two bounded installed HTML/PDF exports.
 test.setTimeout(600_000);
 await withHost(async context=>{
  const {page}=context;let ready=await initializeGraph(context),frame=ready.frame;
  const schema=await resolveSchema(definition),tag=k=>schema.tags.find(t=>t.key===k),prop=k=>schema.properties.find(p=>p.key===k);
  await frame.evaluate(()=>window.logseq.updateSettings({outlineMode:'edit',nativeAuthoring:false,enableStyles:false}));
  const profileTag=tag('design-profile');if(!await call(frame,'Editor','getTag',profileTag.uuid))await call(frame,'Editor','createTag','ll.'+profileTag.name,{uuid:profileTag.uuid});
  await ensureRibbonSchema(frame,schema,['default_block_view','view','design_profile','structure','transition','theme_id']);
  await page.reload({waitUntil:'domcontentloaded'});ready=await readyHost(context);frame=ready.frame;
  const workspace=await call(frame,'Editor','createPage','Profile procedure '+Date.now(),{},{createFirstBlock:false,redirect:false});
  const insert=async(parent,title,type)=>{const n=await call(frame,'Editor','insertBlock',entityUuid(parent),title,{sibling:false,end:true});await call(frame,'Editor','addBlockTag',entityUuid(n),tag(type).uuid);return n;};
  const profile=await insert(workspace,'Reusable card profile','design-profile'),pub=await insert(workspace,'Profile example publication','publication'),slide=await insert(pub,'Profile example slide','slide');
  const plain=await insert(slide,'PROFILE_INHERITED','block'),override=await insert(slide,'PROFILE_OVERRIDE','block');
  await call(frame,'App','pushState','page',{name:entityUuid(workspace)});await frame.evaluate(()=>window.logseq.hideMainUI());
  const controls=n=>page.locator(`.ls-block[blockid="${entityUuid(n)}"]`).first().locator(':scope > .ll-outline-controls');
  console.log('Profile procedure: native fixture ready');const profileControls=controls(profile);
  const profileView=fieldSelect(profileControls,'default_block_view');await choose(profileControls,'default_block_view','card');await expect(profileView).toBeEnabled();await expect(profileView).toHaveValue('card');
  const pubControls=controls(pub);await choose(pubControls,'structure','flat');await expect(fieldSelect(pubControls,'structure')).toHaveValue('flat');
  await showField(pubControls,'design_profile');await pubControls.locator('[data-ll-field=design_profile] button').click();
  const picker=frame.locator('#field-design_profile');await expect(picker).toBeVisible();await picker.selectOption(String(entityId(profile)));
  const originalPicker=await picker.elementHandle();await picker.locator('..').getByRole('button',{name:'Save',exact:true}).click();await expect.poll(()=>originalPicker.evaluate(el=>el.isConnected)).toBe(false);await expect(frame.locator('#property-editor .ll-ribbon button').first()).toBeVisible();
  const property=await call(frame,'Editor','getProperty',prop('design_profile').apiKey);
  const readRef=async()=>{const r=await call(frame,'DB','datascriptQuery',`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${entityUuid(pub)}"]]`);return referenceIds(attr(r[0][0],property.ident??attr(property,'db/ident')));};
  await expect.poll(readRef).toContain(entityId(profile));await frame.evaluate(()=>window.logseq.hideMainUI());
  const over=controls(override);const view=fieldSelect(over,'view');await choose(over,'view','plain');await expect(view).toBeEnabled();await expect(view).toHaveValue('plain');
  // The documented unset type is a normal fallback, never a write on opening.
  const type=controls(slide).locator('[data-ll-field=slide_type] select');await expect(type).toHaveValue('standard');await expect(controls(slide).locator('[data-ll-field=slide_type]')).toHaveAttribute('data-ll-value-state','unset');
  console.log('Profile procedure: reference and local override saved');const exportResults=[];
  if(process.env.LECTURER_CONTEXT_INSTALLED){
   const themeCatalog=path.join(outputRoot,'profile-theme-catalog');
   const themeDir=path.join(themeCatalog,'themes','profile-e2e');
   await fs.mkdir(themeDir,{recursive:true});
   await fs.writeFile(path.join(themeDir,'manifest.yaml'),[
    'id: profile-e2e','type: theme','extends: default','appearance-interface: suite-appearance-v1',
    'authoring-defaults:', "  theme_accent: '#9f2133'", '',
   ].join('\n'));
   const themeKey=prop('theme_id').apiKey;
   await call(frame,'Editor','upsertBlockProperty',entityUuid(profile),themeKey,'profile-e2e');
   const themeProperty=await call(frame,'Editor','getProperty',themeKey);
   const readTheme=async()=>{
    const rows=await call(frame,'DB','datascriptQuery',`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${entityUuid(profile)}"]]`);
    const raw=attr(rows[0][0],themeProperty.ident??attr(themeProperty,'db/ident'));
    if(typeof raw==='string')return raw;
    const nodeId=entityId(raw);
    if(!Number.isInteger(nodeId))return raw;
    const values=await call(frame,'DB','datascriptQuery',`[:find (pull ?e [*]) :in $ :where [(ground ${nodeId}) ?e]]`);
    const value=values?.[0]?.[0];
    return attr(value,'logseq.property/value')??attr(value,'block/title');
   };
   await expect.poll(readTheme).toBe('profile-e2e');
   await page.evaluate(async()=>window.apis.doAction(['server/do','start']));
   for(const phase of ['override','reset']){
    if(phase==='reset'){await choose(over,'view','');await expect(view).toBeEnabled();await expect(over.locator('[data-ll-field=view]')).toHaveAttribute('data-ll-value-state','unset');}
    const child=exec(process.env.LECTURER_CONTEXT_PYTHON,['-I',path.resolve('installed-export.py')],{cwd:process.cwd(),timeout:120000,maxBuffer:4*1024*1024});
    child.child.stdin.end(JSON.stringify({installed_site:process.env.LECTURER_CONTEXT_INSTALLED,api:context.config.api,graph:ready.nativeGraphUuid,publication:entityUuid(pub),artifact_root:path.join(outputRoot,'profile-export-'+phase),theme_catalog:themeCatalog}));
    const result=JSON.parse((await child).stdout),html=await fs.readFile(path.join(result.directory,result.targets.presentation.entrypoint),'utf8');
    expect(html).toContain('--pub-accent:#9f2133');
    expect(await fs.readFile(path.join(result.directory,path.dirname(result.targets.document.entrypoint),'main.typ'),'utf8')).toContain('#9f2133');
    const expected=phase==='override'?'plain':'card';
    const classes=await page.evaluate(html=>{const doc=new DOMParser().parseFromString(html,'text/html');return ['PROFILE_INHERITED','PROFILE_OVERRIDE'].map(marker=>[...doc.querySelectorAll('.pub-node')].find(el=>el.querySelector(':scope > .pub-body')?.textContent.includes(marker))?.className);},html);
    expect(classes[0]).toContain('pub-view-card');expect(classes[1]).toContain('pub-view-'+expected);
    const pdf=await fs.readFile(path.join(result.directory,result.targets.document.entrypoint));expect(pdf.subarray(0,5).toString()).toBe('%PDF-');
    console.log('Profile procedure: exported '+phase);exportResults.push({phase,generationId:result.generationId,expectedView:expected,targets:result.targets});
   }
  }else{await choose(over,'view','');await expect(view).toBeEnabled();await expect(view).toHaveValue('');}
  // Removing the reference preserves the reusable profile and its authored default.
  await showField(pubControls,'design_profile');await pubControls.locator('[data-ll-field=design_profile] button').click();await frame.locator('#field-design_profile').locator('..').getByRole('button',{name:'Clear local value',exact:true}).click();await expect.poll(readRef).toEqual([]);expect(await call(frame,'Editor','getBlock',entityUuid(profile))).toBeTruthy();
  await writeJson(path.join(outputRoot,'ribbon-profile.json'),{host:ready.host,build:ready.build,profile:entityUuid(profile),publication:entityUuid(pub),exportStatus:exportResults.length?'passed':'not-run',exportResults});
 },{name:'ribbon-profile',server:true});
});
