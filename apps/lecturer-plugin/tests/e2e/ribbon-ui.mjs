/** Operate the outline ribbon in the native host the way an author does.
 * Fields are reached through their tab and details; choices go through the visible
 * control form (segments, gallery, swatches, toggle or list). The hidden canonical select
 * keeps the stored value, so tests read values and the save lock from it. */
const visible=locator=>locator.isVisible().catch(()=>false);

/** Selects a tab, through the More tabs menu when the tab bar has moved it there. */
export async function openTab(controls,tab){
  if(await tab.isVisible())return tab.click();
  const name=(await tab.textContent()).trim();
  await controls.locator('.ll-tab-overflow').click();
  await controls.page().locator('.ll-explicit-menu [role=menuitem]',{hasText:name}).first().click();
}
/** Opens the tab and details that contain a field and returns the field. */
export async function showField(controls,key){
  const field=controls.locator(`[data-ll-field=${key}]`).first();
  const reveal=async()=>{
    if(!await field.count())return false;
    await field.evaluate(el=>{const details=el.closest('details');if(details)details.open=true;});
    return visible(field);
  };
  await controls.locator('[data-ll-tab]').first().waitFor();
  if(await reveal())return field;
  for(const tab of await controls.locator('[data-ll-tab]').all()){await openTab(controls,tab);if(await reveal())return field;}
  const seen=await controls.evaluate(root=>({tabs:[...root.querySelectorAll('[data-ll-tab]')].map(t=>t.dataset.llTab+':'+t.getAttribute('role')),fields:[...root.querySelectorAll('[data-ll-field]')].map(f=>f.dataset.llField)}));
  throw new Error(`No ribbon tab shows the field ${key}: ${JSON.stringify(seen)}`);
}

/** The canonical value carrier of a choice field, visible or not. */
export const fieldSelect=(controls,key)=>controls.locator(`[data-ll-field=${key}] select`).first();

/** Stores a choice through the field's visible control; an empty value removes the local value. */
export async function choose(controls,key,value){
  const field=await showField(controls,key),select=field.locator('select').first();
  if(await visible(select)){await select.selectOption(value);return;}
  const toggle=field.locator('.ll-toggle').first();
  if(await toggle.count()){
    await toggle.click({button:'right'});
    const page=controls.page(),items=page.locator('.ll-explicit-menu [role=menuitem]');
    if(value===''){await page.getByRole('menuitem',{name:'Reset to default',exact:true}).click();return;}
    // The explicit menu lists the Yes value first and the No value second.
    await items.nth(value==='true'?0:1).click();return;
  }
  if(value===''){
    const local=field.locator('[role=radio][aria-checked=true][data-ll-state=local], .ll-choice-unknown');
    if(await local.count())await local.first().click();
    return;
  }
  const option=field.locator(`[role=radio][data-ll-option="${value}"]`).first();
  if(await option.getAttribute('aria-checked')==='true'&&await option.getAttribute('data-ll-state')==='local')return;
  await option.click();
}
