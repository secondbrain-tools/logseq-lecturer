const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const files = [
  '../../template-modules/plugins/rectdraw/rectdraw.js',
  'lecturer-templates/standard-vscode-app/lib/plugin/rectdraw/rectdraw.js',
  'lecturer-templates/standard-ann-app/lib/plugin/rectdraw/rectdraw.js',
];

function harness(file, rect = { left: 100, top: 50, width: 800, height: 400 }) {
  const events = {}, windowEvents = {}, revealEvents = {}, frames = new Map();
  const messages = [], children = [];
  let id = 0;
  const element = () => ({
    style: {}, dataset: {}, classList: { toggle() {} },
    appendChild() {}, remove() { const i = children.indexOf(this); if (i >= 0) children.splice(i, 1); },
  });
  const slide = { ...element(),
    getBoundingClientRect: () => rect,
    appendChild: el => children.push(el),
    querySelectorAll: () => children.slice(),
  };
  const document = {
    head: element(), body: element(), createElement: element,
    addEventListener: (name, fn) => { events[name] = fn; },
    removeEventListener: name => { delete events[name]; },
  };
  const window = {
    location: { protocol: 'https:', origin: 'https://example.test' },
    parent: { postMessage: data => messages.push(JSON.parse(data)) },
    getComputedStyle: () => ({ position: 'relative' }),
    addEventListener: (name, fn) => { windowEvents[name] = fn; },
    removeEventListener: name => { delete windowEvents[name]; },
  };
  const reveal = {
    indices: { h: 1, v: 2 },
    getConfig: () => ({}), getScale: () => .123, // Deliberately unlike the actual geometry.
    getCurrentSlide: () => slide,
    getIndices: () => reveal.indices,
    getSlide: (h, v) => h === 1 && v === 2 ? slide : null,
    on: (name, fn) => { revealEvents[name] = fn; },
    off: name => { delete revealEvents[name]; },
  };
  const context = {
    module: { exports: {} }, exports: {}, document, window,
    requestAnimationFrame: fn => { frames.set(++id, fn); return id; },
    cancelAnimationFrame: id => frames.delete(id),
  };
  vm.runInNewContext(fs.readFileSync(path.join(root, file), 'utf8'), context);
  const plugin = context.module.exports(); plugin.init(reveal);
  const fire = (name, props) => events[name]({ button: 0, preventDefault() {}, stopPropagation() {}, ...props });
  return {
    children, messages, plugin,
    flush() { const batch = [...frames.values()]; frames.clear(); batch.forEach(fn => fn()); },
    draw(x1, y1, x2, y2) {
      fire('keydown', { key: 'r' });
      fire('mousedown', { clientX: x1, clientY: y1 });
      fire('mouseup', { clientX: x2, clientY: y2 });
    },
    receive(data) { windowEvents.message({ origin: window.location.origin, data: JSON.stringify({
      namespace: 'hs-rectdraw', type: 'upsert', sourceId: 'remote',
      slide: { h: 1, v: 2 }, rectId: 'remote-rect', ...data,
    }) }); },
    resize(next) { rect = next; },
    clear() { fire('keydown', { key: 'c' }); },
    begin() { fire('keydown', { key: 'r' }); fire('mousedown', { clientX: 300, clientY: 150 }); },
    changeSlide() { reveal.indices = { h: 2, v: 0 }; revealEvents.slidechanged(); },
    move() { fire('mousemove', { clientX: 500, clientY: 250 }); },
  };
}

for (const file of files) {
  test(`${file}: slide-relative rectangle matches differently sized audience`, () => {
    const sender = harness(file);
    sender.draw(300, 150, 700, 350); sender.flush();
    const message = sender.messages.at(-1);
    assert.equal(message.coordinateSpace, 'slide');
    assert.deepEqual(message.rect, { left: .25, top: .25, width: .5, height: .5 });
    const receiver = harness(file, { left: 20, top: 80, width: 400, height: 200 });
    receiver.receive(message); receiver.flush();
    assert.deepEqual(receiver.children[0].style, { left: '25%', top: '25%', width: '50%', height: '50%' });
    assert.deepEqual(sender.children[0].style, receiver.children[0].style);
    receiver.resize({ left: 0, top: -40, width: 1600, height: 900 });
    assert.equal(receiver.children[0].style.width, '50%'); // CSS reprojects automatically.
    assert.equal(receiver.messages.length, 0);
    receiver.receive({ ...message, rect: { left: .5, top: .5, width: .25, height: .25 } });
    assert.equal(receiver.children.length, 1);
    assert.equal(receiver.children[0].style.left, '50%');
    receiver.receive({ type: 'clear' });
    assert.equal(receiver.children.length, 0);
  });

  test(`${file}: reverse drag and outside-slide positions stay unclamped`, () => {
    const h = harness(file);
    h.draw(900, 550, -100, -50); h.flush();
    assert.deepEqual(h.messages[0].rect, { left: -.25, top: -.25, width: 1.25, height: 1.5 });
    assert.equal(h.children[0].style.left, '-25%');
    h.clear(); h.flush();
    assert.equal(h.children.length, 0);
    assert.equal(h.messages.at(-1).type, 'clear');
  });

  test(`${file}: legacy pixels, malformed geometry, and unavailable slides`, () => {
    const h = harness(file);
    h.receive({ rect: { left: 10, top: 20, width: 30, height: 40 } });
    assert.equal(h.children[0].style.left, '10px');
    h.receive({ rectId: 'bad', rect: { left: 0, top: 0, width: -1, height: 2 } });
    h.receive({ rectId: 'nan', rect: { left: 'bad', top: 0, width: 1, height: 2 } });
    h.receive({ slide: { h: 3, v: 0 }, rectId: 'other', rect: { left: 0, top: 0, width: 1, height: 2 } });
    assert.equal(h.children.length, 1);
    const invalid = harness(file, { left: 0, top: 0, width: 0, height: 400 });
    invalid.draw(100, 100, 200, 200); invalid.flush();
    assert.equal(invalid.children.length, 0);
    assert.equal(invalid.messages.length, 0);
  });

  test(`${file}: navigation stops drawing and destroy removes listeners`, () => {
    const h = harness(file);
    h.begin(); h.changeSlide(); h.move(); h.flush();
    assert.equal(h.messages.length, 0);
    assert.equal(h.children[0].style.width, '0px');
    h.plugin.destroy(); h.flush();
  });
}

test('canonical and legacy rectangle plugins remain identical', () => {
  const canonical = fs.readFileSync(path.join(root, files[0]), 'utf8');
  for (const file of files.slice(1)) assert.equal(fs.readFileSync(path.join(root, file), 'utf8'), canonical);
});
