import { createExperiment, MAX_DICE, MAX_SAMPLES } from 'experiment';
import { createStacks } from 'stacks';
import { createTray, colors } from 'tray';
import { createComparison } from 'comparison';

const byId = id => document.getElementById(id);
const experiment = createExperiment();
const comparison = createComparison(MAX_SAMPLES);
const stage = byId('stage');
const tray = createTray(stage);
const stacks = createStacks(byId('graph'));
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const roll = byId('roll'), batch = byId('batch'), automatic = byId('auto');
let rolling = false, timer;

function icon(i,x,y) {
  const pips = [[[-4,-4],[0,0],[4,4]], [[-4,-4],[4,-4],[-4,4],[4,4]], [[0,0]]][i];
  return '<g transform="translate('+x+' '+y+')"><rect x="-9" y="-9" width="18" height="18" rx="4" fill="'+
    (i === 0 ? '#08767d' : colors[i])+'"/><g fill="'+(i===1?'#13373e':'white')+'">'+
    pips.map(([cx,cy]) => '<circle cx="'+cx+'" cy="'+cy+'" r="1.55"/>').join('')+'</g></g>';
}

for (let n=1; n<=MAX_DICE; n++) {
  const label = document.createElement('label');
  const positions = [[[26,24]],[[15,24],[37,24]],[[15,14],[37,14],[26,35]]][n-1];
  label.innerHTML = '<input name="dice" type="radio" value="'+n+'" aria-label="'+
    (n===1?'1 die':n+' dice')+'"><svg viewBox="0 0 52 48" aria-hidden="true">'+
    positions.map(([x,y],i)=>icon(i,x,y)).join('')+'</svg>';
  label.firstChild.addEventListener('change',()=>reset(n));
  byId('choices').append(label);
}

function controls() {
  clearTimeout(timer);
  const state = experiment.snapshot();
  const remaining = MAX_SAMPLES - state.samples;
  roll.disabled = batch.disabled = !remaining || state.automatic;
  automatic.disabled = !remaining;
  batch.querySelector('span').textContent = 'Roll ' + Math.min(100,remaining || 100);
  automatic.setAttribute('aria-pressed',String(state.automatic));
  automatic.querySelector('span').textContent = state.automatic ? 'Pause' : 'Automatic';
  automatic.querySelector('path').setAttribute('d', state.automatic ? 'M8 5v14M16 5v14' : 'M6 4v16l13-8z');
  if (state.automatic && !rolling && !document.hidden) timer = setTimeout(()=>play(1),450);
}

function chart(state) {
  stacks.update(state);
  byId('counter').innerHTML = '<b>'+state.samples+'</b> / '+MAX_SAMPLES;
  byId('counter').title = state.samples === MAX_SAMPLES ? 'Reset to roll again' : 'Rolls recorded';
}

function reset(count) {
  experiment.reset();
  if (count) experiment.setDice(count);
  const state = experiment.snapshot();
  rolling = false;
  byId('choices').querySelector('[value="'+state.dice+'"]').checked = true;
  tray.show([3,4,1].slice(0,state.dice),false);
  stage.setAttribute('aria-label', state.dice === 1 ? 'One die' : state.dice + ' dice');
  chart(state);
  controls();
}

function play(count,animate = true) {
  if (rolling) tray.settle();
  if (experiment.snapshot().samples === MAX_SAMPLES) return;
  rolling = true;
  experiment.roll(count);
  const state = experiment.snapshot();
  const values = state.rolls.at(-1);
  controls();
  tray.show(values,animate && !motion.matches,()=>{
    rolling = false;
    stage.setAttribute('aria-label', 'Last roll: ' + values.join(', '));
    chart(state);
    controls();
  });
}

roll.onclick = () => play(1);
batch.onclick = () => play(100);
automatic.onclick = () => {
  experiment.setAutomatic(!experiment.snapshot().automatic);
  controls();
  if (experiment.snapshot().automatic && !rolling) play(1);
};
byId('reset').onclick = () => reset();
motion.onchange = () => { if (motion.matches) tray.settle(); };
document.onvisibilitychange = () => {
  if (document.hidden) {
    comparison.stop();
    tray.settle();
  }
  stacks.setVisible(!document.hidden && byId('comparison').hidden,experiment.snapshot());
  controls();
};

function changeView() {
  const inspecting = location.hash === '#distribution';
  comparison.stop();
  if (inspecting) {
    experiment.setAutomatic(false);
    if (rolling) tray.settle();
    controls();
    comparison.show(experiment.snapshot());
  }
  document.querySelector('.columns').hidden = inspecting;
  byId('comparison').hidden = !inspecting;
  for (const link of document.querySelectorAll('nav a')) {
    link.setAttribute('aria-current', link.hash === (inspecting ? '#distribution' : '#rolls') ? 'page' : 'false');
  }
  stacks.setVisible(!inspecting && !document.hidden,experiment.snapshot());
}

byId('add-rolls').onclick = () => {
  play(100,false);
  comparison.show(experiment.snapshot());
};
window.addEventListener('hashchange',changeView);
reset();
changeView();
