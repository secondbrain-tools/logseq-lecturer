// Each occurrence owns its view. All three share the same experiment.
import { controls } from './controls.js';
import { histogram } from './comparison.js';

function element(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

function sampleText(samples) {
  return samples === 1 ? '1 sample' : `${samples} samples`;
}

function number(value) {
  return value === null ? '–' : value.toFixed(2);
}

function summary(root) {
  const status = element('p', { class: 'ld-status', role: 'status' });
  const cells = {};
  const row = (label, key) => {
    cells[key] = { observed: element('td'), expected: element('td') };
    return element('tr', {}, element('th', { scope: 'row' }, label), cells[key].observed, cells[key].expected);
  };
  root.append(status, element('table', { class: 'ld-table' },
    element('thead', {}, element('tr', {}, element('td'),
      element('th', { scope: 'col' }, 'Observed'), element('th', { scope: 'col' }, 'Expected'))),
    element('tbody', {}, row('Mean', 'mean'), row('Standard deviation', 'deviation'))));

  return state => {
    status.textContent = `${sampleText(state.samples)} of ${state.dice} ${state.dice === 1 ? 'die' : 'dice'}`;
    cells.mean.observed.textContent = number(state.mean);
    cells.mean.expected.textContent = number(state.expectedMean);
    cells.deviation.observed.textContent = number(state.deviation);
    cells.deviation.expected.textContent = number(state.expectedDeviation);
    root.dataset.samples = String(state.samples);
    root.dataset.expectedMean = String(state.expectedMean);
  };
}

const VIEWS = {
  'experiment-controls': controls,
  'experiment-histogram': histogram,
  'experiment-summary': summary,
};

export const COMPONENT_IDS = Object.keys(VIEWS);

/** Draws one Component into `host` and keeps it in step with the experiment. */
export function renderComponent(host, componentId, experiment) {
  const view = VIEWS[componentId];
  if (!view) throw new Error(`The App lecturer-demo has no Component "${componentId}".`);
  const root = element('div', { class: `ld-experiment ld-${componentId.replace('experiment-', '')}` });
  const update = view(root, experiment);
  update(experiment.snapshot());
  const unsubscribe = experiment.subscribe(update);
  host.replaceChildren(root);
  return {
    setVisible: update.setVisible,
    dispose() {
      unsubscribe();
      update.dispose?.();
      root.remove();
    },
  };
}
