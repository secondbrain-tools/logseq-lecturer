// Logseq reuses outline identity attributes for rows, previews, and property references.
export const OUTLINE_HOST = '.ls-block[blockid],.ls-block[originalblockid]';
const referenceSurfaces = ['.ls-view-body', '.ls-table-row', '.ls-preview-popup', '.property-value-container'];
const referenceSelector = referenceSurfaces.join(',');
const referenceScope = referenceSurfaces.flatMap(selector => [selector, `${selector} *`]).join(',');

export function isReferenceSurface(element) {
  return Boolean(element.closest(referenceSelector));
}

export function outlineStyleSelectors(uuid) {
  return ['blockid', 'originalblockid'].map(attribute =>
    `.ls-block[${attribute}="${uuid}"]:not(:where(${referenceScope}))`);
}

// The parts of a block element that Logseq renders itself, in document order.
const NATIVE_BLOCK_PARTS = ['block-main-container', 'ls-block-content-indent', 'block-children-container'];
const nativeBlockPart = node => NATIVE_BLOCK_PARTS.some(name => node.classList?.contains(name));

/**
 * Whether `node` sits before `anchor` with no native block part in between.
 * Another extension may place an element of its own at the same position.
 * Requiring the position directly before the anchor makes both extensions move
 * their elements in turn without end, which freezes the Logseq window.
 */
export function placedBefore(node, anchor) {
  if (!node || !anchor || node.parentElement !== anchor.parentElement) return false;
  for (let next = node.nextElementSibling; next; next = next.nextElementSibling) {
    if (next === anchor) return true;
    if (nativeBlockPart(next)) return false;
  }
  return false;
}

/**
 * Whether an extension header sits above the native content of its block. A
 * block without a known native part keeps the earlier rule: the header is the
 * first child apart from the layout guide.
 */
export function headerPlaced(host, root, guideClass) {
  if (!host.contains(root)) return false;
  if (!host.children) return true;
  const children = [...host.children];
  const content = children.find(nativeBlockPart);
  if (content) return placedBefore(root, content);
  return children.find(node => !node.classList.contains(guideClass)) === root;
}
