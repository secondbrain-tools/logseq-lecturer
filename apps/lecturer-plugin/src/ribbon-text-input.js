const departureIntent = new WeakMap();

function trackDeparture(document) {
  let intent = departureIntent.get(document);
  if (intent) return intent;
  intent = {source:null, pointerTarget:null};
  departureIntent.set(document, intent);

  const record = event => {
    if (!event.isTrusted || event.type === 'keydown' && event.key !== 'Tab') return;
    const source = document.activeElement;
    intent.source = source;
    intent.pointerTarget = event.type === 'pointerdown' ? event.target : null;
    setTimeout(() => {
      if (intent.source === source) intent.source = null;
    }, 0);
  };
  document.addEventListener('pointerdown', record, true);
  document.addEventListener('keydown', record, true);
  return intent;
}

export function saveTextOnLeave(input, save, isCurrent) {
  if (!['text', 'url', 'textarea'].includes(input.type)) return;
  const intent = trackDeparture(input.ownerDocument);
  let composing = false;
  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; });
  input.addEventListener('blur', event => {
    const target = event.relatedTarget ?? intent.pointerTarget;
    if (intent.source !== input || composing || !target || !input.isConnected || !isCurrent()) return;
    intent.source = null;
    const commit = intent.pointerTarget?.closest?.('[data-ll-explicit-commit]');
    const editor = input.closest('.ll-outline-controls, #property-editor');
    if (commit && editor?.contains(commit)) {
      const field = commit.closest('[data-ll-field]');
      if (!field || field.contains(input)) return;
    }
    void save();
  });
}
