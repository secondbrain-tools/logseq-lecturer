import { compareRolls } from 'distribution';

const get = id => document.getElementById(id);
const percent = p => (100*p).toFixed(1)+'%';
const signed = x => (x >= .05 ? '+' : x <= -.05 ? '−' : '')+Math.abs(x).toFixed(1);

function details(bin,n,variation,dice) {
  const {sum,count,share,expected,p,range:[low,high]} = bin;
  get('selected').textContent = 'Sum '+sum;
  get('actual-count').textContent = n ? count : '–';
  get('actual-share').textContent = n ? percent(share) : '–';
  get('fair-count').textContent = n ? expected.toFixed(1) : '–';
  get('fair-share').textContent = percent(p);
  get('gap-count').textContent = n ? signed(count-expected) : '–';
  get('gap-share').textContent = n ? signed((share-p)*100)+' pp' : '–';
  const info = get('interpretation');
  info.hidden = !variation && !get('expected').checked;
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
export function createComparison(limit) {
  const bins = get('bins'), cursor = get('cursor'), replay = get('replay'), variation = get('variation');
  const expected = get('expected');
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
    const peak = Math.max(...list.map(b => Math.max(b.share,b.p,shaded ? b.range[1]/n : 0)));
    // A small number of labelled scales keeps early extremes and rare sums readable.
    const top = peak <= .25 ? .25 : peak <= .5 ? .5 : 1;
    if (ceiling !== top) {
      ceiling = top;
      const steps = top === 1 ? 4 : 5;
      const grid = get('grid');
      grid.replaceChildren();
      for (let i=0; i<=steps; i++) {
        const mark = document.createElement('span');
        mark.style.bottom = 100*i/steps+'%';
        mark.textContent = Math.round(100*top*i/steps)+'%';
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
      col.style.setProperty('--observed',bin.share/top*100+'%');
      col.style.setProperty('--predicted',bin.p/top*100+'%');
      col.setAttribute('aria-pressed',String(i===selected));
      col.setAttribute('aria-label','Sum '+bin.sum+', '+bin.count+' observed'+
        (expected.checked ? ', expected share '+percent(bin.p) : ''));
    });
    get('prev-sum').disabled = selected === 0;
    get('next-sum').disabled = selected === list.length-1;
    details(list[selected],n,shaded,state.dice);
  }

  function show(snapshot) {
    stop();
    const changed = !state || state.dice !== snapshot.dice;
    state = snapshot;
    cursor.max = Math.max(1,state.samples);
    cursor.value = cursor.max;
    cursor.disabled = replay.disabled = state.samples < 2;
    variation.disabled = !state.samples;
    const remaining = limit-state.samples;
    get('add-rolls').disabled = !remaining;
    get('add-rolls').textContent = remaining ? 'Roll '+Math.min(remaining,100) : 'Limit reached';
    const comparison = compareRolls(state,state.samples);
    if (changed || !state.samples) {
      selected = state.dice === 1 ? 0 : comparison.favorites[0]-state.minSum;
      bins.replaceChildren(...comparison.bins.map(({sum},i) => {
        const button = document.createElement('button');
        button.type = 'button';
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
  return { show, stop };
}
