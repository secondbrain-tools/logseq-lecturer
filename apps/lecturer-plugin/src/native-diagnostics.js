/** On-demand, read-only evidence for the existing native-control safeguard.
 * Reports identities/reason codes only: never node titles, values or DOM text.
 * This module does not grant permission to hide anything.
 */
import {entityIdent,entityTitle} from './model.js';
import {NATIVE_TOGGLE,nativeToggle,nativeAddControl,nativeDisclosure,assessNativeControls} from './native-properties.js';
export const NATIVE_HOST='.ls-block[blockid],.ls-block[originalblockid]';
const ROW='.property-pair,.bottom-property-pill';
const OWN=(host,node)=>node.closest(NATIVE_HOST)===host&&!node.closest('.ll-outline-controls');
export function diagnosticLabels(inv,properties){
  const title=entityTitle;
  const counts=new Map();for(const p of properties){const t=title(p);counts.set(t,(counts.get(t)??0)+1);}
  return new Map([...inv.properties].filter(([,p])=>counts.get(title(p))===1).map(([k,p])=>[title(p),k]));
}
export function inspectNativeSurface(state,labels,settings){
  const {host}=state,fields=new Set(state.model.all.map(p=>p.key));
  const rows=[];
  for(const row of host.querySelectorAll(ROW)){
    if(!OWN(host,row)||row.matches('.hidden-properties-toggle-row,'+NATIVE_TOGGLE))continue;
    const title=row.getAttribute('data-property-title')||row.querySelector('.property-key-inner .property-k,.property-k')?.textContent?.trim();
    const key=labels.get(title),managed=fields.has(key);
    rows.push({managed,reason:managed?'managed':key?'outside-current-type':title?'unresolved-or-ambiguous-label':'no-recognized-key',
      lecturerSuppressed:row.classList.contains('ll-outline-native-duplicate')});
  }
  const disclosure=nativeDisclosure(host,NATIVE_HOST);
  // If the native DOM has a definite state, it is authoritative just as in hideDuplicates.
  const requested=typeof disclosure==='boolean'?disclosure:state.requested;
  const scope=state.scope??{lecturerOnly:false,reasons:[{code:'inventory-unavailable'}]};
  const gate=assessNativeControls({enabled:settings.compactNativeControls!==false,lecturerOnly:scope.lecturerOnly,
    manual:state.native,disclosure,requested,foreignRows:rows.some(r=>!r.managed)});
  const controls=[];
  for(const control of host.querySelectorAll('.hidden-properties-toggle-row,'+NATIVE_TOGGLE+',.ls-new-property')){
    if(!OWN(host,control))continue;
    // One visible disclosure control can match both its row and its button.
    // Report its row only; a hidden child still records the parent's suppression below.
    if(!control.matches('.hidden-properties-toggle-row')&&control.closest('.hidden-properties-toggle-row'))continue;
    const add=control.matches('.ls-new-property');
    const recognized=!add||nativeAddControl(control)||Boolean(nativeToggle(control.querySelector('button')));
    const editable=Boolean(control.querySelector('input,textarea,[contenteditable=true],.property-pair'));
    const focused=control.contains(host.ownerDocument.activeElement);
    const extra=[];
    if(!recognized)extra.push({code:'control-unrecognized'});
    if(editable)extra.push({code:'control-editing'});
    if(focused)extra.push({code:'control-focused'});
    const suppressedAncestor=control.closest('.ll-outline-native-redundant');
    const suppressed=Boolean(suppressedAncestor&&OWN(host,suppressedAncestor));
    controls.push({kind:add?(nativeAddControl(control)?'add-property':recognized?'hidden-properties':'unrecognized-add-area'):'hidden-properties',
      recognized,editable,focused,lecturerSuppressed:suppressed,eligibleForSuppression:gate.hide&&recognized&&!editable&&!focused,
      reasons:[...gate.reasons,...extra]});
  }
  return {uuid:state.uuid,scope,disclosure:disclosure===undefined?'not-found':disclosure===null?'unknown':disclosure?'expanded':'collapsed',
    manualNative:Boolean(state.native),requestedNative:Boolean(requested),rows,controls,reasons:gate.reasons,
    notObserved:controls.length===0};
}
export function enrichIdentityReasons(reasons,entities){
  return reasons.map(reason=>{
    const r={...reason};
    // Only idents leave this resolver, never entity titles or field values.
    if(Number.isInteger(r.entityId)){const ident=entityIdent(entities.get(r.entityId));if(ident)r.ident=ident;}
    if(Number.isInteger(r.ownerId)){const ident=entityIdent(entities.get(r.ownerId));if(ident)r.ownerIdent=ident;}
    return r;
  });
}
function safe(s){return String(s??'').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').slice(0,240);}
function ref(r){return r.ident?safe(r.ident):`entity #${r.entityId} (identifier unavailable)`;}
export function reasonText(r){
  switch(r.code){
    case 'structural-allowlist-invalid':return 'Structural-tag list is invalid; native access retained. Use exact logseq.class/... identifiers.';
    case 'structural-lookup-limit':return 'Structural-tag lookup limit reached; unresolved definitions keep native access available.';
    case 'structural-lookup-failed':return 'Structural-tag definitions could not be read; native access retained.';
    case 'structural-references-unknown':return `Unrecognized field/parent reference format on structural tag: ${ref(r)}. Native access retained.`;
    case 'structural-tag-property':return `Non-Lecturer or unresolved field on an allowlisted structural tag: ${ref(r)} (owner ${r.ownerIdent?safe(r.ownerIdent):'entity #'+r.ownerId}).`;
    case 'allowed-structural-tag':return `Recognized structural tag: ${ref(r)}${r.ownerIdent?' (parent of '+safe(r.ownerIdent)+')':''}; its fields and parents are still checked.`;
    case 'node-unavailable':return 'Node could not be read.';
    case 'inventory-unavailable':return 'Complete Lecturer inventory is unavailable.';
    case 'linked-node':return 'Linked-node property surface; native access retained.';
    case 'no-recognized-tags':return 'No directly assigned Lecturer tag available for Lecturer-only verification.';
    case 'unmanaged-tag':return `${r.ident?.startsWith('logseq.class/')?'Unclassified built-in tag':'Unmanaged or unresolved tag'}: ${ref(r)}.`;
    case 'unmanaged-parent-tag':return `Unmanaged or unresolved parent tag: ${ref(r)} (referenced by ${r.ownerIdent?safe(r.ownerIdent):'entity #'+r.ownerId}).`;
    case 'unmanaged-tag-property':return `Non-Lecturer or unresolved field on a managed tag: ${ref(r)} (owner ${r.ownerIdent?safe(r.ownerIdent):'entity #'+r.ownerId}).`;
    case 'unclassified-attribute':return `${r.attribute?.startsWith('logseq.property/')?'Unclassified built-in attribute':'Unclassified property/attribute'}: ${safe(r.attribute)} (value omitted).`;
    case 'compaction-disabled':return 'Hide redundant native property controls is switched off.';
    case 'not-lecturer-only':return 'Lecturer-only ownership could not be established; see scope evidence.';
    case 'unrecognized-rows':return 'Unrecognized, ambiguous or out-of-type native property rows remain.';
    case 'native-fields-requested':return 'Native fields explicitly enabled in the Lecturer menu.';
    case 'native-expanded':return 'Native properties explicitly expanded.';
    case 'disclosure-unknown':return 'Native disclosure state could not be recognized.';
    case 'native-reveal-requested':return 'Native reveal requested; disclosure markup is currently absent.';
    case 'control-unrecognized':return 'Control markup/plus glyph is not recognized safely.';
    case 'control-editing':return 'Control contains an active input or property row.';
    case 'control-focused':return 'Control currently contains keyboard focus.';
    default:return 'Unclassified diagnostic reason: '+safe(r.code)+'.';
  }
}
export function formatNativeDiagnostics(result){
  const lines=['Native controls diagnostics (read-only)',`Captured: ${safe(result.capturedAt)}`,
    `Lecturer: ${safe(result.build?.version||'unknown')} / build ${safe(result.build?.fingerprint||'unknown')} / ${safe(result.build?.entry||'unknown entry')}`,
    'Scope: mounted Lecturer surfaces only. Report excludes authored text, property values, graph path, raw DOM and theme CSS.',
    'Identifiers may contain user-chosen names. Review before sharing. Diagnostics do not change the active policy.'];
  for(const note of result.notes??[])lines.push('NOTE: '+safe(note));
  if(!result.nodes.length)lines.push('No mounted Lecturer surface was inspected. No conclusion about native controls on other pages.');
  for(const [i,node]of result.nodes.entries()){
    lines.push('',`Surface ${i+1}: node ${safe(node.uuid)}`,
      `  Native disclosure: ${node.disclosure}; Lecturer Native fields: ${node.manualNative?'enabled':'disabled'}.`,
      `  Scope: ${node.scope.lecturerOnly?'Lecturer-only verified':'native access retained conservatively'}.`);
    if(node.scope.structural){
      lines.push('  Structural-tag allowlist: '+(node.scope.structural.configured.map(safe).join(', ')||'(empty; strict classification)')+'.');
      for(const r of node.scope.structural.recognized)lines.push('    - '+reasonText(r));
    }
    for(const r of node.scope.reasons)lines.push('    - '+reasonText(r));
    for(const r of node.reasons)if(r.code!=='not-lecturer-only')lines.push('  Reason: '+reasonText(r));
    const unresolved=node.rows.filter(r=>!r.managed);
    lines.push(`  Property rows: ${node.rows.filter(r=>r.managed).length} recognized Lecturer; ${unresolved.length} unrecognized/out-of-type.`);
    if(unresolved.length)for(const reason of ['no-recognized-key','unresolved-or-ambiguous-label','outside-current-type']){
      const n=unresolved.filter(r=>r.reason===reason).length;if(n)lines.push(`    - ${n} row(s): ${reason}; row text/values omitted.`);
    }
    if(node.notObserved)lines.push('  No recognized lower-control selector matches. Controls may be absent or use different markup; the title-hover action is outside this inspection.');
    for(const c of node.controls){
      lines.push(`  ${c.kind}: ${c.lecturerSuppressed?'suppressed by Lecturer':'not suppressed by Lecturer'}.`);
      for(const r of c.reasons.filter(r=>['control-unrecognized','control-editing','control-focused'].includes(r.code)))lines.push('    - '+reasonText(r));
      if(c.lecturerSuppressed!==c.eligibleForSuppression)lines.push('    - Rendered state differs from the current safeguard decision; refresh may be pending. No repair was attempted.');
    }
  }
  lines.push('','Title-hover Set property is outside Lecturer suppression and is not modified by this diagnostic.',
    'Snapshot only; themes and other plugins can change visibility independently. No graph writes, UI toggles or fixes were performed.');
  return lines.join('\n');
}
