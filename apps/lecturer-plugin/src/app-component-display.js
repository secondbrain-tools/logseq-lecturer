import {glyph} from './property-glyph.js';

export function appComponentName(componentId) {
  if (typeof componentId !== 'string') return '';
  const name = componentId.trim()
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[._\s-]+/).filter(Boolean);
  return name.map((word,index) => index === 0
    ? word[0].toUpperCase() + word.slice(1)
    : /^[A-Z0-9]+$/.test(word) ? word : word.toLowerCase()).join(' ');
}

const titleStyle = `
.ll-app-component-heading{display:inline-flex;align-items:flex-start;gap:6px;min-width:0;max-width:100%;color:var(--ll-c-text,var(--ll-panel-text,CanvasText))}
.ll-app-component-heading>.ll-property-glyph{flex:none;width:16px;height:16px;margin-top:1px}
.ll-app-component-heading-text{display:grid;min-width:0;overflow-wrap:anywhere}
.ll-app-component-name{font-size:.875rem;font-weight:650;line-height:1.3}
.ll-app-component-kind{font-size:.6875rem;line-height:1.4;color:var(--ll-c-muted,var(--ll-panel-muted,CanvasText))}
`;

export function appComponentTitle(doc, componentId) {
  if (!doc.head.querySelector('[data-ll-app-component-title-style]')) {
    const style = doc.createElement('style');
    style.dataset.llAppComponentTitleStyle = 'true';
    style.textContent = titleStyle;
    doc.head.append(style);
  }
  const name = appComponentName(componentId);
  const root = doc.createElement('span');
  root.className = 'll-app-component-heading';
  if (name) root.title = componentId;
  const text = doc.createElement('span');
  text.className = 'll-app-component-heading-text';
  const title = doc.createElement('strong');
  title.className = 'll-app-component-name';
  title.textContent = name || 'App Component';
  text.append(title);
  if (name) {
    const kind = doc.createElement('span');
    kind.className = 'll-app-component-kind';
    kind.textContent = 'App Component';
    text.append(kind);
  }
  root.append(glyph(doc, 'plug'), text);
  return root;
}

export function documentFallbackHint(doc) {
  const hint = doc.createElement('p');
  hint.className = 'll-document-fallback';
  const label = doc.createElement('strong');
  label.textContent = 'Document fallback';
  hint.append(label, doc.createTextNode(
    ' Add static content as child blocks. Use Document only for PDF-only content, or Always to also make it available as a Reveal fallback.'));
  return hint;
}
