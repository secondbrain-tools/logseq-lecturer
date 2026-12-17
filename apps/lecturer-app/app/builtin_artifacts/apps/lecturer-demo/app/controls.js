import { MAX_DICE, MAX_SAMPLES } from './experiment.js';
import { createStacks } from './stacks.js';
import { createTray, colors } from './tray.js';

let radioGroup = 0;

function icon(i,x,y) {
  const pips = [[[-4,-4],[0,0],[4,4]], [[-4,-4],[4,-4],[-4,4],[4,4]], [[0,0]]][i];
  return '<g transform="translate('+x+' '+y+')"><rect x="-9" y="-9" width="18" height="18" rx="4" fill="'+
    (i === 0 ? '#08767d' : colors[i])+'"/><g fill="'+(i===1?'#13373e':'white')+'">'+
    pips.map(([cx,cy]) => '<circle cx="'+cx+'" cy="'+cy+'" r="1.55"/>').join('')+'</g></g>';
}

export function controls(root, experiment) {
  root.innerHTML = `
  <div class="ld-columns">
    <div class="ld-panel" aria-label="Experiment controls">
      <fieldset>
        <legend>Number of dice</legend>
        <div class="ld-choices"></div>
      </fieldset>
      <button class="ld-roll" data-action="roll"><svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(-18 12 12)"><rect x="4" y="4" width="16" height="16" rx="3"/><path stroke-width="3" d="M8.5 8.5h0M12 12h0M15.5 15.5h0"/></g></svg>Roll</button>
      <button class="ld-batch" data-action="roll-100"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5v14l9-7zM12 5v14l9-7z"/></svg><span>Roll 100</span></button>
      <button class="ld-auto" data-action="automatic" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4v16l13-8z"/></svg><span>Automatic</span></button>
    </div>
    <div class="ld-tray" aria-label="Dice tray">
      <div class="ld-stage" role="img" aria-label="Dice" aria-live="polite"></div>
    </div>
    <div class="ld-plot" aria-label="Rolls by sum">
      <div class="ld-stats">
        <strong class="ld-heading">Rolls by sum</strong>
        <span class="ld-counter" role="status"><b>0</b> / 300</span>
        <button class="ld-reset" data-action="reset" aria-label="Reset" title="Reset">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1.5 7M4 4v6h6"/></svg>
        </button>
      </div>
      <div class="ld-graph"></div>
      <div class="ld-axis">Sum</div>
    </div>
  </div>`;
  const get = name => root.querySelector('.ld-' + name);
  const stage = get('stage');
  const tray = createTray(stage);
  const stacks = createStacks(get('graph'));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const roll = get('roll'), batch = get('batch'), automatic = get('auto');
  const group = 'ld-dice-' + (++radioGroup);
  const positions = [[[26,24]], [[15,24],[37,24]], [[15,14],[37,14],[26,35]]];
  for (let n = 1; n <= MAX_DICE; n++) {
    const label = document.createElement('label');
    label.innerHTML = '<input type="radio" name="'+group+'" value="'+n+'" aria-label="'+n+'">'+
      '<svg viewBox="0 0 52 48" aria-hidden="true">'+
      positions[n-1].map(([x,y],i)=>icon(i,x,y)).join('')+'</svg>';
    label.firstChild.onchange = () => experiment.setDice(n);
    get('choices').append(label);
  }

  roll.onclick = () => experiment.roll(1);
  batch.onclick = () => experiment.roll(100);
  automatic.onclick = () => experiment.setAutomatic(!experiment.snapshot().automatic);
  get('reset').onclick = () => experiment.reset();

  let visible = false;
  let previous;
  function paint(state, animate) {
    const faces = state.rolls.at(-1);
    stage.setAttribute('aria-label', faces ? 'Last roll: '+faces.join(', ') : 'Dice');
    tray.show(faces ?? [3,4,1].slice(0,state.dice), animate && !!faces && !motion.matches);
  }

  function update(state) {
    const remaining = MAX_SAMPLES - state.samples;
    roll.disabled = batch.disabled = !remaining || state.automatic;
    automatic.disabled = !remaining;
    automatic.setAttribute('aria-pressed',String(state.automatic));
    automatic.querySelector('span').textContent = state.automatic ? 'Pause' : 'Automatic';
    automatic.querySelector('path').setAttribute('d', state.automatic ? 'M8 5v14M16 5v14' : 'M6 4v16l13-8z');
    batch.querySelector('span').textContent = 'Roll ' + Math.min(100,remaining || 100);

    get('counter').innerHTML = '<b>'+state.samples+'</b> / '+MAX_SAMPLES;
    get('counter').title = remaining ? 'Rolls recorded' : 'Reset to roll again';
    get('choices').querySelector('[value="'+state.dice+'"]').checked = true;
    root.dataset.samples = state.samples;
    root.dataset.dice = state.dice;
    if (visible && (previous?.samples !== state.samples || previous?.dice !== state.dice)) {
      paint(state,true);
      stacks.update(state);
    }
    previous = state;
  }
  const settle = () => { if (visible && motion.matches) tray.settle(); };
  motion.addEventListener('change',settle);
  update.setVisible = value => {
    visible = value;
    if (visible) paint(previous,false);
    else tray.settle();
    stacks.setVisible(visible,previous);
  };
  update.dispose = () => {
    motion.removeEventListener('change',settle);
    tray.dispose();
    stacks.dispose();
  };
  return update;
}
