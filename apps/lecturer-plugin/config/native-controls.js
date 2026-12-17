/** Exact structural tag identities, not visible names or wildcard patterns.
 * This list relaxes tag membership only. Every resolved definition's own fields
 * and parents are still checked, and unrelated stored properties stay blockers.
 * The UI override is stored locally in plugin settings, not in the graph.
 */
export const DEFAULT_NATIVE_STRUCTURAL_TAGS = Object.freeze([
  'logseq.class/Page',
  'logseq.class/Root'
]);
export const DEFAULT_NATIVE_STRUCTURAL_TAGS_TEXT = DEFAULT_NATIVE_STRUCTURAL_TAGS.join('\n');
