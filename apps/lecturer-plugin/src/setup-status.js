/**
 * Setup status and preview summaries for the Install schema entry point.
 * Pure presentation logic: no host, DOM or graph access. The status reflects the
 * plugin-local installation checkpoint only; it is never a reading of the graph.
 */
import { sha1 } from './sha1.js';

export const DEFAULT_SETUP_OPTIONS = Object.freeze({ prefix:'ll.', resetNames:false, hideEmpty:true });

const sorted = values => [...(values ?? [])].map(String).sort();

/** Digest of definitions that decide whether Install / update has work to do. Prefix and labels are excluded. */
export function schemaFingerprint(schema) {
  const projection = {
    version:schema.version,
    tags: [...schema.tags].sort((a,b) => a.key.localeCompare(b.key)).map(t => ({
      key:t.key, uuid:t.uuid, parents:sorted(t.parents), properties:sorted(t.properties)
    })),
    properties: [...schema.properties].sort((a,b) => a.key.localeCompare(b.key)).map(p => ({
      key:p.key, apiKey:p.apiKey ?? null, type:p.type, cardinality:p.cardinality ?? null,
      choices:sorted((p.choices ?? []).map(c => c.uuid)), nodeTags:sorted(p.nodeTags),
      nativeDefaultChoice:p.nativeDefaultChoice ?? null
    })),
    retired: [...(schema.retiredAssociations ?? [])].map(r => ({ tag:r.tag, properties:sorted(r.properties) }))
      .sort((a,b) => a.tag.localeCompare(b.tag))
  };
  const digest = sha1(new TextEncoder().encode(JSON.stringify(projection)));
  return [...digest].map(b => b.toString(16).padStart(2,'0')).join('');
}

const STOPPED = new Set(['installing','failed','uninstalling']);
const latest = (...dates) => dates.filter(Boolean).sort().at(-1) ?? null;

/**
 * Derive the Setup status for one graph.
 * kind: unchecked | update | current | check | stopped
 * primary/secondary: { action:'review'|'verify', label } or null
 */
export function deriveSetupStatus({ checkpoint, fingerprint, checkFailed = false, formatDate = iso => new Date(iso).toLocaleString() } = {}) {
  const status = baseStatus(checkpoint, fingerprint, formatDate);
  // A check in this session found problems: keep the status, offer the repair route.
  if (checkFailed && (status.kind === 'current' || status.kind === 'check')) {
    return { ...status, text:`${status.text} The last check found problems.`, primary:{ action:'review', label:'Review changes' }, secondary:{ action:'verify', label:'Check installation' } };
  }
  return status;
}

function baseStatus(checkpoint, fingerprint, formatDate) {
  const phase = checkpoint?.phase;
  if (STOPPED.has(phase)) {
    const step = phase === 'uninstalling' ? 'Remove unused schema' : (checkpoint.lastStep || 'an unknown step');
    return { kind:'stopped', title:'Installation stopped', lastStep:step, recordedAt:checkpoint.failedAt ?? null,
      text:`Stopped at: ${step}. Earlier changes may already be stored.`,
      primary:{ action:'review', label:'Review changes' }, secondary:null };
  }
  if (phase !== 'installed') {
    return { kind:'unchecked', title:'Not checked on this device', recordedAt:null,
      text:'This device has no installation record for this graph. It may already contain Lecturer tags from another device.',
      primary:{ action:'review', label:'Review and install' }, secondary:null };
  }
  const recordedAt = latest(checkpoint.installedAt, checkpoint.verifiedAt);
  const when = recordedAt ? formatDate(recordedAt) : 'at an unknown time';
  if (!checkpoint.schemaFingerprint) {
    return { kind:'check', title:'Check needed', recordedAt,
      text:`Installed ${when} with an earlier plugin version. Check the installation once.`,
      primary:{ action:'verify', label:'Check installation' }, secondary:{ action:'review', label:'Review and update' } };
  }
  if (checkpoint.schemaFingerprint !== fingerprint) {
    return { kind:'update', title:'Update available', recordedAt,
      text:`Installed ${when}. This plugin version adds or changes tags and fields.`,
      primary:{ action:'review', label:'Review and update' }, secondary:null };
  }
  return { kind:'current', title:'Up to date', recordedAt, text:`Checked ${when} on this device.`, primary:null,
    secondary:{ action:'verify', label:'Check installation' } };
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const CHANGE_LINES = [
  [['create-tag'], 'new tag', 'new tags'],
  [['rename-tag'], 'renamed tag', 'renamed tags'],
  [['create-property'], 'new field', 'new fields'],
  [['rename-property'], 'renamed field', 'renamed fields'],
  [['create-choice','prepare-choice'], 'choice update', 'choice updates'],
  [['add-parent','add-tag-property'], 'link between tags and fields', 'links between tags and fields'],
  [['configure-empty-display'], 'display setting', 'display settings'],
  [['retire-tag-field'], 'retired field link (values are kept)', 'retired field links (values are kept)']
];
const CONFLICT_TEXT = {
  'tag-title-taken': t => `"${t}" is already used by another tag. Rename that tag or choose another prefix under Options.`,
  'uuid-occupied': t => `The identity reserved for "${t}" is used by another page or block. Check the full report before continuing.`,
  'property-shape': t => `The field "${t}" already exists with a different value type. It needs an explicit migration; see the full report.`,
  'node-restriction': t => `The field "${t}" is limited to different tags than expected. It needs an explicit migration; see the full report.`,
  'choice': t => `A choice of "${t}" conflicts with an existing value. See the full report.`
};

/** Turn a Preview changes result into short author-facing lines. */
export function summarizePlan(plan) {
  const actions = new Map();
  for (const change of plan.changes ?? []) actions.set(change.action, (actions.get(change.action) ?? 0) + 1);
  const lines = [];
  const rename = (plan.changes ?? []).find(change => change.action === 'rename-tag' && change.from);
  for (const [kinds, one, many] of CHANGE_LINES) {
    const n = kinds.reduce((sum, kind) => sum + (actions.get(kind) ?? 0), 0);
    if (!n) continue;
    const example = kinds.includes('rename-tag') && rename ? `, for example ${rename.from} → ${rename.title}` : '';
    lines.push(plural(n, one, many) + example);
  }
  const known = new Set(CHANGE_LINES.flatMap(([kinds]) => kinds));
  const other = [...actions].filter(([kind]) => !known.has(kind)).reduce((sum, [,n]) => sum + n, 0);
  if (other) lines.push(plural(other, 'other schema update', 'other schema updates'));

  const details = plan.conflictDetails ?? [];
  const conflicts = details.map(d => (CONFLICT_TEXT[d.kind] ?? (() => `A conflict blocks the installation. See the full report.`))(d.title));
  // Defensive: strings without details still block confirmation.
  for (let i = details.length; i < (plan.conflicts?.length ?? 0); i++) conflicts.push('A conflict blocks the installation. See the full report.');

  const kept = { tag:0, field:0 };
  for (const d of plan.noteDetails ?? []) { if (d.kind === 'tag-title-kept') kept.tag++; else kept.field++; }
  const parts = [kept.tag && plural(kept.tag, 'custom tag title', 'custom tag titles'), kept.field && plural(kept.field, 'custom field label', 'custom field labels')].filter(Boolean);
  const notesLine = parts.length ? `${parts.join(' and ')} ${kept.tag + kept.field === 1 ? 'is' : 'are'} kept` : '';

  const onlyRenames = actions.size === 1 && actions.has('rename-tag');
  return { lines, conflicts, notesLine, onlyRenames, empty:!lines.length && !conflicts.length };
}

/** True when an Options value differs from its default. The prefix lives under Maintenance. */
export function optionsDiffer({ resetNames, hideEmpty }) {
  return Boolean(resetNames) !== DEFAULT_SETUP_OPTIONS.resetNames || Boolean(hideEmpty) !== DEFAULT_SETUP_OPTIONS.hideEmpty;
}
