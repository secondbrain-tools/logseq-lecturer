import { attr, entityId, referenceIds } from './model.js';

const DELETED = 'logseq.property/deleted-at';

/**
 * The nodes with one of the given tags that are not in Logseq's recycle bin. Logseq 2 marks a
 * deleted page or block with `logseq.property/deleted-at`; a node is recycled when it or one of
 * its ancestors carries the mark (openspec recycled-pages). Ancestors are read one level per batch.
 */
export async function nodeCandidates(gateway, tagIds) {
  const nodes = await gateway.taggedNodes(tagIds);
  const known = new Map(nodes.map(node => [entityId(node), node]));
  const recycled = new Set();
  // Every candidate walks up its parent chain; `current` holds the ancestor it has reached.
  let current = new Map(nodes.map(node => [entityId(node), node]));
  for (let depth = 0; depth < 128 && current.size; depth++) {
    const next = new Map();
    for (const [id, node] of current) {
      if (attr(node, DELETED) != null) { recycled.add(id); continue; }
      const parent = referenceIds(attr(node, 'block/parent'))[0];
      if (parent != null) next.set(id, parent);
    }
    const wanted = [...new Set(next.values())].filter(parent => !known.has(parent));
    if (wanted.length) for (const row of await gateway.pullMany(wanted)) known.set(entityId(row), row);
    current = new Map([...next].filter(([, parent]) => known.has(parent)).map(([id, parent]) => [id, known.get(parent)]));
  }
  return nodes.filter(node => !recycled.has(entityId(node)));
}
