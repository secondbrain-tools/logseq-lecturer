// Browser entry of the built-in demonstration App "lecturer-demo".
//
// Logseq Lecturer imports this module once per deck. Module scope is therefore
// the place for state that every occurrence of the App shares: one experiment
// and one timer. Each occurrence gets its own view and its own handle.
import { createExperiment } from './experiment.js';
import { renderComponent } from './views.js';

const ROLL_INTERVAL_MS = 1200;

let experiment = null;
let timer = null;
const visibleOccurrences = new Set();

// Automatic rolling runs only while a viewer can see a result of it.
function syncTimer() {
  const run = experiment.snapshot().automatic && visibleOccurrences.size > 0;
  if (run && timer === null) {
    timer = setInterval(() => experiment.roll(1), ROLL_INTERVAL_MS);
  } else if (!run && timer !== null) {
    clearInterval(timer);
    timer = null;
  }
}

function sharedExperiment() {
  if (!experiment) {
    experiment = createExperiment();
    experiment.subscribe(syncTimer);
  }
  return experiment;
}

/** Called once per deck, after Reveal is ready and before the first mount. */
export function initializeApp() {
  sharedExperiment();
}

/** Called once per occurrence, when it first becomes visible. */
export function mountComponent({ host, componentId }) {
  const view = renderComponent(host, componentId, sharedExperiment());
  const occurrence = {};
  return {
    setVisible(visible) {
      view.setVisible?.(visible);
      if (visible) visibleOccurrences.add(occurrence);
      else visibleOccurrences.delete(occurrence);
      syncTimer();
    },
    dispose() {
      visibleOccurrences.delete(occurrence);
      syncTimer();
      view.dispose();
    },
  };
}
