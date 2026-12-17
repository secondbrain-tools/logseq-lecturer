import {readArtifactList} from './artifact-list.js';
import {validateAuthoringValue} from './authoring-contract.js';

const artifactListStyle = `
.ll-artifact-list{display:grid;gap:5px;min-width:0}
.ll-artifact-list ul{margin:0;padding:0;list-style:none;display:grid;gap:4px}
.ll-artifact-list label{margin:0}
.ll-artifact-list li,.ll-artifact-list-add{display:flex;align-items:center;gap:6px}
.ll-artifact-list li{justify-content:space-between}
.ll-artifact-list code{overflow-wrap:anywhere;min-width:0}
.ll-artifact-list-add input{flex:1;min-width:0}
.ll-artifact-list button{flex:none}
.ll-artifact-list > button{justify-self:start}
.ll-artifact-list [hidden]{display:none}
`;

export function artifactListControl(doc, spec, value, onChange) {
  if (!doc.head.querySelector('[data-ll-artifact-list-style]')) {
    const style = doc.createElement('style');
    style.dataset.llArtifactListStyle = 'true';
    style.textContent = artifactListStyle;
    doc.head.append(style);
  }
  const root = doc.createElement('div');
  root.className = 'll-artifact-list';
  const state = doc.createElement('small');
  state.setAttribute('aria-live','polite');
  const list = doc.createElement('ul');
  list.setAttribute('aria-label', spec.label);
  const addRow = doc.createElement('div');
  addRow.className = 'll-artifact-list-add';
  const entry = doc.createElement('input');
  entry.type = 'text';
  entry.placeholder = 'Artifact ID';
  entry.setAttribute('aria-label', spec.label + ' artifact ID');
  entry.spellcheck = false;
  const button = label => {
    const node = doc.createElement('button');
    node.type = 'button';
    node.textContent = label;
    return node;
  };
  const add = button('Add ID');
  const mode = button('');
  const error = doc.createElement('small');
  error.setAttribute('role', 'alert');
  error.hidden = true;
  addRow.append(entry, add);
  root.append(state, list, addRow, mode, error);

  let current;
  function render(raw) {
    current = readArtifactList(spec, raw);
    const {kind, ids} = current;
    state.textContent = kind === 'inherit' ? 'Inherit' : kind === 'invalid'
      ? 'Stored list is invalid. Choose Inherit to replace it.' : ids.length ? '' : 'Using an empty list';
    list.hidden = !ids.length;
    addRow.hidden = kind === 'invalid';
    mode.textContent = kind === 'inherit' ? 'Use an empty list' : 'Inherit';
    list.replaceChildren(...ids.map((id, index) => {
      const row = doc.createElement('li');
      const label = doc.createElement('code');
      label.textContent = id;
      const remove = button('Remove');
      remove.setAttribute('aria-label', 'Remove ' + id);
      remove.addEventListener('click', () => {
        change(JSON.stringify(ids.filter((_, i) => i !== index)));
        (list.children[index]?.lastElementChild ?? entry).focus();
      });
      row.append(label, remove);
      return row;
    }));
  }
  function change(raw) {
    error.hidden = true;
    entry.removeAttribute('aria-invalid');
    render(raw);
    onChange(raw);
  }
  function insert() {
    if (current.kind === 'invalid') return;
    const id = entry.value.trim();
    if (!id) return;
    if (current.ids.includes(id)) {
      error.textContent = 'This ID is already in the list.';
    } else {
      const raw = JSON.stringify([...current.ids, id]);
      try {
        validateAuthoringValue(spec, raw);
        entry.value = '';
        change(raw);
        entry.focus();
        return;
      } catch {
        error.textContent = 'Use the exact ID with lowercase letters, digits, dots, underscores or hyphens.';
      }
    }
    error.hidden = false;
    entry.setAttribute('aria-invalid', 'true');
    entry.focus();
  }
  add.addEventListener('click', insert);
  entry.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    insert();
  });
  mode.addEventListener('click', () => change(current.kind === 'inherit' ? '[]' : ''));
  render(value);
  return {root, entry, render};
}

let suggestionSerial = 0;
export function showAppIdSuggestions(input, ids) {
  let list = input.parentElement.querySelector('datalist');
  if (!list && ids.length) {
    list = input.ownerDocument.createElement('datalist');
    list.id = 'll-app-id-suggestions-' + ++suggestionSerial;
    input.parentElement.append(list);
  }
  if (!list) return;
  list.replaceChildren(...ids.map(id => {
    const option = input.ownerDocument.createElement('option');
    option.value = id;
    return option;
  }));
  if (ids.length) input.setAttribute('list', list.id);
  else input.removeAttribute('list');
}
