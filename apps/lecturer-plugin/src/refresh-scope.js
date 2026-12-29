import { UUID_RE, attr, entityId, entityIdent, entityTitle, referenceIds } from './model.js';

// DB builds can report only the post-image of a block. Accept the complete
// ordinary shape observed in Logseq DB. A partial patch is not a negative.
const fields = new Set([
  'updatedAt',
  'createdAt',
  'classPropertyIdents',
  'parent',
  'txId',
  'id',
  'positionedProperties',
  'refsCount',
  'rawTitle',
  'uuid',
  'order',
  'title',
  'page',
  'hasChildren?',
]);
const identity = (row) => Number.isSafeInteger(row?.id) && row.id > 0 && UUID_RE.test(row.uuid);
const empty = (items) => items == null || (Array.isArray(items) && !items.length);

function ordinary(row, typeIdent) {
  const journal =
    row.tags?.[0]?.ident === 'logseq.class/Journal' &&
    Number.isSafeInteger(row.journalDay) &&
    /^\d{8}$/.test(String(row.journalDay));
  const page =
    typeof row.name === 'string' &&
    !row.parent &&
    !row.page &&
    row.tags?.length === 1 &&
    (journal || row.tags[0]?.ident === 'logseq.class/Page');
  if (!page && (!identity(row.page) || !identity(row.parent) || typeof row.order !== 'string')) return false;
  return (
    Object.keys(row).every(
      (key) =>
        fields.has(key) || (page && (key === 'name' || key === 'tags' || (journal && key === 'journalDay')))
    ) &&
    typeof row['hasChildren?'] === 'boolean' &&
    typeof row.title === 'string' &&
    row.title === row.rawTitle &&
    row.refsCount === 0 &&
    Array.isArray(row.classPropertyIdents) &&
    (!row.classPropertyIdents.length ||
      (typeIdent &&
        row.classPropertyIdents.every(
          (ident) =>
            typeof ident === 'string' &&
            ident.startsWith('plugin.property.logseq-lecturer/') &&
            ident !== typeIdent
        ))) &&
    row.positionedProperties &&
    !Object.keys(row.positionedProperties).length
  );
}

// Opening a page can create the native "Unlinked references" view. The SDK
// reports its hidden system page alongside it. Verify the pair, including
// ownership and the absence of other tags or fields, before narrowing scope.
function nativeView(rows) {
  if (rows.length !== 2) return false;
  const page = rows.find((row) => row['builtIn?'] === true && row['hide?'] === true);
  const view = rows.find((row) => row.featureType === 'unlinked-references');
  if (
    !page ||
    !view ||
    page === view ||
    page.name !== '$$$views' ||
    !identity(view.viewFor) ||
    view.groupByProperty?.ident !== 'block/page' ||
    view.type?.ident !== 'logseq.property.view/type.list' ||
    ![view.page, view.parent].every((ref) => ref?.id === page.id && ref.uuid === page.uuid)
  )
    return false;
  const parent = { ...page },
    child = { ...view };
  for (const key of ['builtIn?', 'hide?']) delete parent[key];
  for (const key of ['featureType', 'viewFor', 'type', 'groupByProperty', 'sortGroupsDesc?'])
    delete child[key];
  return ordinary(parent) && ordinary(child);
}

// Unknown changes can affect definitions, including the first schema installed
// outside the plugin. Never infer absence from a page route or a missing model.
export function refreshScope(event, definitions) {
  const rows = event?.blocks;
  if (
    !Array.isArray(rows) ||
    !rows.length ||
    rows.length > 100 ||
    !empty(event.txData) ||
    !empty(event.deletedBlockUuids) ||
    !empty(event['deleted-block-uuids'])
  )
    return null;
  const ids = new Set(),
    uuids = new Set();
  for (const row of rows) {
    if (!identity(row) || ids.has(row.id) || uuids.has(row.uuid) || definitions?.has(row.uuid)) return null;
    ids.add(row.id);
    uuids.add(row.uuid);
  }
  if (nativeView(rows)) return { rows, ids, uuids, plain: true, nativeView: true };
  const tagged = rows.filter((row) => !ordinary(row));
  if (!tagged.length) return { rows, ids, uuids, plain: true };
  // Native tagged paragraph edits may have display metadata or custom fields.
  // Limit style reads to their projections only when these are content rows.
  if (
    tagged.every(
      (row) =>
        identity(row.page) &&
        identity(row.parent) &&
        typeof row.order === 'string' &&
        !entityIdent(row) &&
        !row.name &&
        Array.isArray(row.tags) &&
        row.tags.length &&
        row.tags.every((tag) => identity(tag) && entityIdent(tag).startsWith('plugin.class.logseq-lecturer/'))
    )
  ) {
    return { rows, ids, uuids, plain: false, tagged: new Set(tagged.map((row) => row.uuid)) };
  }
  return null;
}

// A move also reports stationary parents. Their child count can change without
// changing containment or the inputs read by their descendants.
export function parentFacts(node) {
  if (!node || entityIdent(node) || attr(node, 'block/link')) return null;
  return {
    id: entityId(node),
    title: entityTitle(node),
    parent: entityId(attr(node, 'block/parent')),
    order: attr(node, 'block/order'),
    tags: referenceIds(attr(node, 'block/tags')),
  };
}

export function changedDependencies(scope, cache) {
  const changed = new Set(scope.ids);
  for (const row of scope.rows) {
    const entry = cache.get(row.uuid),
      before = entry?.facts;
    if (
      !before ||
      entry.model ||
      before.id !== row.id ||
      before.title !== row.title ||
      before.parent !== row.parent?.id ||
      before.order !== row.order
    )
      continue;
    const tags = row.tags ?? [];
    if (before.tags.length === tags.length && before.tags.every((id, i) => tags[i].id === id))
      changed.delete(row.id);
  }
  return changed;
}

// Compare actual native inputs of a tagged parent, never just expanded SDK
// tags. Updated timestamps do not affect ordering, content or eligibility.
export function sameParent(before, after) {
  if (!before || !after || !Number.isSafeInteger(entityId(before)) || entityId(before) !== entityId(after))
    return false;
  const inputs = (node) =>
    Object.keys(node)
      .filter((key) => ![':block/updated-at', 'block/updated-at', 'updatedAt'].includes(key))
      .sort()
      .map((key) => [key, node[key]]);
  return JSON.stringify(inputs(before)) === JSON.stringify(inputs(after));
}

// A complete native paragraph with no formatting syntax can never expose
// contextual fields, even if its parent is a Slide. Only use this as a
// negative decision. Full native reads still supply every editable model.
export function plainParagraph(row) {
  return row.parent && row.title.length <= 4096 && /^[\p{L}\p{M}\p{N}\p{Zs}.,!?():;'"’-]*$/u.test(row.title);
}

// A Slide reported alongside a moving paragraph does not need another
// defaults check if its complete post-image matches the tracked tag set.
export function unchangedTags(row, before, typeIdent) {
  if (
    !before ||
    before.uuid !== row.uuid ||
    before.type.length ||
    before.tags.length !== row.tags.length ||
    !row.tags.every((tag) => before.tags.includes(tag.id))
  )
    return false;
  const { tags, ...rest } = row;
  // Logseq expands the identifiers of fields available on the class even
  // when none has a value. A class offering Block type still needs read-back.
  return ordinary(rest, typeIdent);
}
