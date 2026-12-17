import { compareRolls } from './distribution.js';
import { MAX_SAMPLES } from './experiment.js';
const percent = p => (100*p).toFixed(1)+'%';
const signed = x => (x >= .05 ? '+' : x <= -.05 ? '−' : '')+Math.abs(x).toFixed(1);

function details(get,bin,n,variation,dice) {
  const {sum,count,share,expected,p,range:[low,high]} = bin;
  get('selected').textContent = 'Sum '+sum;
  get('actual-count').textContent = n ? count : '–';
  get('actual-share').textContent = n ? percent(share) : '–';
  get('fair-count').textContent = n ? expected.toFixed(1) : '–';
  get('fair-share').textContent = percent(p);
  get('gap-count').textContent = n ? signed(count-expected) : '–';
  get('gap-share').textContent = n ? signed((share-p)*100)+' pp' : '–';
  const info = get('interpretation');
  info.hidden = !variation && !get('expected-toggle').checked;
  if (variation) {
    const where = count < low ? 'below' : count > high ? 'above' : 'within';
    const interval = low === high ? String(low) : low+'–'+high;
    info.textContent = 'At least 95% of fair runs of this length give '+interval+
      ' hits for this sum. Your count is '+where+' that range.';
  } else if (dice === 1) {
    info.textContent = 'Each face has a 1 in 6 chance.';
  } else {
    const outcomes = 6**dice;
    const ways = Math.round(p*outcomes);
    info.textContent = ways+' of '+outcomes+' possible '+(dice===2?'pairs':'triples')+
      (ways===1?' gives ':' give ')+sum+'.';
  }
}

// The cursor selects a prefix of one snapshot. Playback cannot draw new samples.
export function histogram(root, experiment) {
  root.innerHTML = `
  <div class="ld-comparison" aria-label="Distribution">
    <div class="ld-compare-body">
      <div class="ld-figure">
        <div class="ld-key">
          <span><i class="ld-swatch"></i>Observed</span>
          <label><input class="ld-expected-toggle" type="checkbox" autocomplete="off">Expected</label>
          <label><input class="ld-variation" type="checkbox">95% range</label>
        </div>
        <div class="ld-chart">
          <div class="ld-grid" aria-hidden="true"></div>
          <div class="ld-bins" role="group" aria-label="Select a sum"></div>
          <svg class="ld-model" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <polygon class="ld-band"></polygon>
            <polyline class="ld-curve"></polyline>
          </svg>
        </div>
        <div class="ld-axis">Sum</div>
      </div>
      <div class="ld-detail" aria-label="Selected sum">
        <div class="ld-pick">
          <strong class="ld-selected"></strong>
          <button class="ld-prev-sum" aria-label="Previous sum"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
          <button class="ld-next-sum" aria-label="Next sum"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
        </div>
        <table>
          <thead><tr><td></td><th><button class="ld-counts">Counts</button></th><th><button class="ld-shares">Shares</button></th></tr></thead>
          <tbody>
            <tr><th>Observed</th><td class="ld-actual-count"></td><td class="ld-actual-share"></td></tr>
            <tr><th>Expected</th><td class="ld-fair-count"></td><td class="ld-fair-share"></td></tr>
            <tr><th>Difference</th><td class="ld-gap-count"></td><td class="ld-gap-share" title="Difference in percentage points"></td></tr>
          </tbody>
        </table>
        <p class="ld-interpretation"></p>
      </div>
    </div>
    <div class="ld-timeline">
      <button class="ld-replay">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4v16l13-8z"/></svg>
        <span>Replay</span>
      </button>
      <input class="ld-cursor" type="range" min="1" max="1" value="1" aria-label="Rolls shown">
      <output class="ld-position" aria-live="off"></output>
      <button class="ld-add-rolls">Roll 100</button>
    </div>
  </div>`;
  const get = name => root.querySelector('.ld-' + name);
  const units = { counts: get('counts'), shares: get('shares') };
  let counts = false;
  const bins = get('bins'), cursor = get('cursor'), replay = get('replay'), variation = get('variation');
  const expected = get('expected-toggle');
  let state, selected, timer, ceiling;

  function stop() {
    clearInterval(timer);
    timer = null;
    replay.querySelector('span').textContent = 'Replay';
    replay.querySelector('path').setAttribute('d','M6 4v16l13-8z');
  }

  function select(index) {
    selected = index;
    draw();
  }

  function draw() {
    const n = state.samples ? Number(cursor.value) : 0;
    const comparison = compareRolls(state,n);
    const list = comparison.bins;
    const shaded = variation.checked && n > 0;
    const peak = Math.max(...list.map(b => Math.max(b.share, b.p, shaded ? b.range[1]/n : 0)));
    // A small number of labelled scales keeps early extremes and rare sums readable.
    const percentageTop = peak <= .25 ? .25 : peak <= .5 ? .5 : 1;
    const steps = counts ? 5 : percentageTop === 1 ? 4 : 5;
    const axisMax = counts ? Math.max(1,Math.ceil(peak*n/steps))*steps : percentageTop;
    const top = counts ? axisMax/(n || 1) : axisMax;
    root.dataset.display = counts ? 'counts' : 'shares';
    root.dataset.shown = n;
    for (const [unit,button] of Object.entries(units)) {
      button.setAttribute('aria-pressed',String(unit === root.dataset.display));
    }
    if (ceiling !== axisMax) {
      ceiling = axisMax;
      const grid = get('grid');
      grid.replaceChildren();
      for (let i=0; i<=steps; i++) {
        const mark = document.createElement('span');
        mark.style.bottom = 100*i/steps+'%';
        mark.textContent = counts ? axisMax*i/steps : Math.round(100*top*i/steps)+'%';
        grid.append(mark);
      }
    }
    get('position').textContent = n+' / '+state.samples+' rolls';
    cursor.setAttribute('aria-valuetext',n+' of '+state.samples+' rolls');
    const progress = state.samples > 1 ? (n-1)/(state.samples-1) : 0;
    cursor.style.setProperty('--played',progress*100+'%');
    const points = value => list.map((b,i) => (i+.5)*100/list.length+','+(1-value(b)/top)*100);
    get('curve').setAttribute('points',expected.checked ? points(b=>b.p).join(' ') : '');
    get('band').setAttribute('points',shaded ?
      [...points(b=>b.range[1]/n),...points(b=>b.range[0]/n).reverse()].join(' ') : '');
    list.forEach((bin,i) => {
      const col = bins.children[i];
      col.dataset.count = bin.count;
      col.classList.toggle('ld-expected',expected.checked);
      col.style.setProperty('--observed',bin.share/top*100+'%');
      col.style.setProperty('--predicted',bin.p/top*100+'%');
      col.setAttribute('aria-pressed',String(i===selected));
      col.setAttribute('aria-label','Sum '+bin.sum+', '+bin.count+' observed'+
        (expected.checked ? ', expected share '+percent(bin.p) : ''));
    });
    get('prev-sum').disabled = selected === 0;
    get('next-sum').disabled = selected === list.length-1;
    details(get,list[selected],n,shaded,state.dice);
  }

  function show(snapshot) {
    if (state && state.samples === snapshot.samples && state.dice === snapshot.dice) return;
    stop();
    root.dataset.samples = snapshot.samples;
    const changed = !state || state.dice !== snapshot.dice;
    state = snapshot;
    cursor.max = Math.max(1,state.samples);
    cursor.value = cursor.max;
    cursor.disabled = replay.disabled = state.samples < 2;
    variation.disabled = !state.samples;
    const remaining = MAX_SAMPLES-state.samples;
    get('add-rolls').disabled = !remaining;
    get('add-rolls').textContent = remaining ? 'Roll '+Math.min(remaining,100) : 'Limit reached';
    if (changed || !state.samples) {
      const comparison = compareRolls(state,state.samples);
      selected = state.dice === 1 ? 0 : comparison.favorites[0]-state.minSum;
      bins.replaceChildren(...comparison.bins.map(({sum},i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'ld-bar';
        button.dataset.sum = sum;
        button.innerHTML = '<i></i><span>'+sum+'</span>';
        button.onclick = () => select(i);
        return button;
      }));
    }
    draw();
  }

  get('prev-sum').onclick = () => select(selected-1);
  get('next-sum').onclick = () => select(selected+1);
  cursor.oninput = () => { stop(); draw(); };
  expected.onchange = variation.onchange = draw;
  replay.onclick = () => {
    if (timer) return stop();
    if (cursor.value === cursor.max) cursor.value = 1;
    replay.querySelector('span').textContent = 'Pause';
    replay.querySelector('path').setAttribute('d','M8 5v14M16 5v14');
    draw();
    timer = setInterval(()=>{
      cursor.stepUp();
      draw();
      if (cursor.value === cursor.max) stop();
    },Math.min(550,Math.max(45,9000/state.samples)));
  };
  units.counts.onclick = () => { counts = true; draw(); };
  units.shares.onclick = () => { counts = false; draw(); };
  get('add-rolls').onclick = () => experiment.roll(100);
  show.setVisible = visible => {
    if (!visible) stop();
    else if (experiment.snapshot().automatic) experiment.setAutomatic(false);
  };
  show.dispose = stop;
  return show;
}
