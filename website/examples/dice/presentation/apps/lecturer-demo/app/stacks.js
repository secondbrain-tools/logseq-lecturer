// One row is one recorded throw. The horizontal axis never moves. Falling
// rows and the rows at rest use the same scale, based on the tallest stack.
const WIDTH = 720;
const FLOOR = 234;
const FALL_MS = 380;
const STAGGER_MS = 18;
const PIPS = [
  [], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8],
];

function svg(tag, attributes) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}

// Face coordinates occupy a unit square so the falling dice and settled rows
// keep the same proportions as their scale changes.
function diceRow(faces) {
  const row = svg('g', { class: 'ld-row' });
  faces.forEach((face, index) => {
    const die = svg('g', { class: 'ld-die', transform: 'translate(' + (index - faces.length / 2) + ' 0)' });
    die.append(svg('rect', { x: .04, y: .04, width: .92, height: .92, rx: .17 }));
    for (const spot of PIPS[face]) {
      die.append(svg('circle', { cx: .26 + (spot % 3) * .24, cy: .26 + Math.floor(spot / 3) * .24, r: .079 }));
    }
    row.append(die);
  });
  return row;
}

export function createStacks(root) {
  const plot = svg('svg', { class: 'ld-stacks', viewBox: '0 0 720 272', role: 'img' });
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let frame = null;
  let lanes = [];
  let rows = [];
  let dieSize = 0;
  let shown = 0;
  root.append(plot);

  function clear(state) {
    plot.replaceChildren();
    rows = [];
    shown = 0;
    const width = WIDTH / state.counts.length;
    dieSize = Math.min(42, width * .88 / state.dice);
    lanes = state.counts.map((_, index) => {
      const centre = (index + .5) * width;
      const label = svg('text', { x: centre, y: FLOOR + 26 });
      label.textContent = state.minSum + index;
      plot.append(svg('rect', { class: 'ld-lane', x: index * width + 2, y: 1,
        width: width - 4, height: FLOOR, rx: 5 }), label);
      return { centre, label, height: 0 };
    });
  }

  function showLast(row) {
    for (const lane of lanes) lane.label.classList.toggle('ld-current', lane === row.lane);
  }

  function paint(now) {
    frame = null;
    // Begin zooming as each new high row enters. Reach its final scale
    // before contact, including when a whole batch lands in one column.
    let height = 1;
    let active = 0;
    for (const row of rows) {
      if (row.start > now) break;
      active += 1;
      const zoom = Math.min(1, (now - row.start) / (FALL_MS * .7));
      height = Math.max(height, (row.level + 1) * zoom);
    }
    const size = Math.min(dieSize, (FLOOR - 12) / height);
    // At a distance each throw becomes one slim band. The tray keeps
    // the latest roll visible at a readable size.
    plot.classList.toggle('ld-compact', size < 11);
    const compact = Math.max(0, Math.min(1, (11 - size) / 5));
    const width = size + (dieSize * .85 - size) * compact;
    for (const lane of lanes) lane.ceiling = FLOOR;
    let moving = active < rows.length;
    for (let index = 0; index < active; index += 1) {
      const row = rows[index];
      const t = Math.min(1, (now - row.start) / FALL_MS);
      if (t < 1) moving = true;
      const target = FLOOR - (row.level + 1) * size;
      // Repeated sums queue above the preceding throw, even if both are
      // still in flight. Gravity accelerates each row towards its seat.
      const y = Math.min(row.lane.ceiling - size, (target + size) * t * t - size);
      row.lane.ceiling = y;
      if (row.settledSize === size) continue;
      row.node.setAttribute('transform', 'translate(' + row.lane.centre + ' ' + y + ') scale(' + width + ' ' + size + ')');
      if (index >= shown) plot.append(row.node);
      if (t === 1) row.settledSize = size;
    }
    if (active > shown) showLast(rows[active - 1]);
    shown = active;
    plot.dataset.landed = moving ? 'false' : 'true';
    if (moving) frame = requestAnimationFrame(paint);
  }

  function settle() {
    cancelAnimationFrame(frame);
    for (const row of rows) row.start = 0;
    paint(Infinity);
  }

  function update(state, immediate = false) {
    if (!visible) return;
    if (immediate || !state.samples) clear(state);
    else if (state.samples === rows.length) return;
    const start = Math.max(performance.now(), (rows.at(-1)?.start ?? 0) + STAGGER_MS);
    const offset = rows.length;
    for (const faces of state.rolls.slice(offset)) {
      const sum = faces.reduce((a, b) => a + b);
      const lane = lanes[sum - state.minSum];
      const node = diceRow(faces);
      node.dataset.sum = sum;
      rows.push({ node, lane, level: lane.height++, start: start + (rows.length - offset) * STAGGER_MS });
    }
    const counts = state.counts.map((count, i) => (state.minSum + i) + ': ' + count);
    plot.setAttribute('aria-label', 'Rolls by sum. ' + counts.join(', '));
    if (immediate || !state.samples || motion.matches) settle();
    else if (frame === null) frame = requestAnimationFrame(paint);
  }

  function setVisible(value, state) {
    visible = value;
    if (visible) update(state, true);
    else settle();
  }

  motion.addEventListener('change', settle);
  return {
    update, setVisible,
    dispose() {
      cancelAnimationFrame(frame);
      motion.removeEventListener('change', settle);
    },
  };
}
