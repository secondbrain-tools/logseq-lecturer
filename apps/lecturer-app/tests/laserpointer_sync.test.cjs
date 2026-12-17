const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const paths = [
  '../../template-modules/plugins/laserpointer/laserpointer.js',
  'app/builtin_artifacts/plugins/laserpointer/laserpointer.js',
];

function harness(file, rect = { left: 100, top: 50, width: 800, height: 400 }) {
  const frames = new Map(), timers = new Map(), messages = [];
  const documentEvents = {}, windowEvents = {}, revealEvents = {};
  let id = 0;
  const element = () => ({
    dataset: {}, style: {}, hidden: false,
    setAttribute() {}, appendChild() {}, remove() {}, classList: { toggle() {} },
  });
  const document = {
    head: element(), body: element(), createElement: element,
    addEventListener: (name, fn) => { documentEvents[name] = fn; },
    removeEventListener: (name) => { delete documentEvents[name]; },
  };
  let dot;
  document.body.appendChild = (el) => { dot = el; };
  const window = {
    innerWidth: 1200, innerHeight: 900,
    location: { protocol: 'https:', origin: 'https://example.test' },
    parent: { postMessage: (data) => messages.push(JSON.parse(data)) },
    addEventListener: (name, fn) => { windowEvents[name] = fn; },
    removeEventListener: (name) => { delete windowEvents[name]; },
    setTimeout: (fn) => { timers.set(++id, fn); return id; },
    clearTimeout: (id) => timers.delete(id),
  };
  const reveal = {
    rect, fallback: null, indices: { h: 1, v: 2 },
    getConfig: () => ({}),
    getCurrentSlide: () => ({ getBoundingClientRect: () => reveal.rect }),
    getSlidesElement: () => ({ getBoundingClientRect: () => reveal.fallback }),
    getIndices: () => reveal.indices,
    on: (name, fn) => { revealEvents[name] = fn; },
    off: (name) => { delete revealEvents[name]; },
  };
  const context = {
    module: { exports: {} }, exports: {}, document, window,
    requestAnimationFrame: (fn) => { frames.set(++id, fn); return id; },
    cancelAnimationFrame: (id) => frames.delete(id),
  };
  vm.runInNewContext(fs.readFileSync(path.join(root, file), 'utf8'), context);
  const plugin = context.module.exports();
  plugin.init(reveal);
  return {
    dot, reveal, messages, plugin,
    flush() { while (frames.size) { const batch = [...frames.values()]; frames.clear(); batch.forEach(fn => fn()); } },
    expire() { const batch = [...timers.values()]; timers.clear(); batch.forEach(fn => fn()); },
    move(x, y) { documentEvents.mousemove({ clientX: x, clientY: y }); },
    toggle() { documentEvents.keydown({ key: 'q', preventDefault() {}, stopPropagation() {} }); },
    receive(data) { windowEvents.message({ origin: window.location.origin, data: JSON.stringify({
      namespace: 'hs-laserpointer', type: 'pos', sourceId: 'remote', active: true,
      visible: true, x: .25, y: .75, ...data,
    }) }); },
    slide(h, v) { reveal.indices = { h, v }; revealEvents.slidechanged(); },
    resize(rect) { reveal.rect = rect; windowEvents.resize(); revealEvents.resize(); },
  };
}

for (const file of paths) {
  test(`${file}: slide-relative sender and differently sized receiver`, () => {
    const sender = harness(file);
    sender.move(300, 350);
    sender.toggle();
    sender.flush();
    const message = sender.messages.at(-1);
    assert.equal(message.coordinateSpace, 'slide');
    assert.equal(message.x, .25);
    assert.equal(message.y, .75);
    assert.deepEqual(message.slideIndices, { h: 1, v: 2 });
    const receiver = harness(file, { left: 20, top: 80, width: 400, height: 200 });
    receiver.receive(message);
    assert.equal(receiver.dot.style.transform, 'translate(120px, 230px)');
    assert.equal(receiver.dot.hidden, false);
    receiver.flush(); receiver.expire(); receiver.flush();
    assert.equal(receiver.dot.hidden, true);
    assert.equal(receiver.messages.length, 0);
  });

  test(`${file}: outside slide coordinates are not clamped`, () => {
    const h = harness(file);
    h.move(-100, 550); h.toggle(); h.flush();
    const message = h.messages.at(-1);
    assert.equal(message.x, -.25);
    assert.equal(message.y, 1.25);
    h.receive({ ...message, sourceId: 'remote' });
    assert.equal(h.dot.style.transform, 'translate(-100px, 550px)');
  });

  test(`${file}: legacy viewport messages and invalid geometry fallback`, () => {
    const h = harness(file, { left: 0, top: 0, width: 0, height: 400 });
    h.receive({ x: .25, y: .75 });
    assert.equal(h.dot.style.transform, 'translate(300px, 675px)');
    h.receive({ x: -2, y: 2 });
    assert.equal(h.dot.style.transform, 'translate(0px, 900px)');
    h.move(300, 675); h.flush();
    assert.equal(h.messages.at(-1).coordinateSpace, 'viewport');
    h.reveal.fallback = { left: 100, top: 75, width: 400, height: 300 };
    h.move(300, 225); h.flush();
    assert.equal(h.messages.at(-1).coordinateSpace, 'slide');
    assert.equal(h.messages.at(-1).x, .5);
    assert.equal(h.messages.at(-1).y, .5);
    h.reveal.rect = { left: NaN, top: 0, width: 400, height: 300 };
    h.receive({ coordinateSpace: 'slide' });
    assert.equal(h.dot.style.transform, 'translate(200px, 300px)');
    h.reveal.fallback = null;
    h.receive({ coordinateSpace: 'slide' });
    assert.equal(h.dot.hidden, true);
  });

  test(`${file}: remote state cancels queued broadcasts and never echoes`, () => {
    const h = harness(file);
    h.toggle(); h.move(100, 100);
    h.receive({ coordinateSpace: 'slide', active: false, visible: false });
    h.flush(); h.expire(); h.flush();
    assert.equal(h.messages.length, 0);
    assert.equal(h.dot.hidden, true);
    h.receive({ coordinateSpace: 'slide' });
    h.flush(); h.expire(); h.flush();
    assert.equal(h.messages.length, 0);
  });

  test(`${file}: mismatched slides are hidden without navigation`, () => {
    const h = harness(file);
    h.receive({ coordinateSpace: 'slide', slideIndices: { h: 2, v: 0 } });
    assert.equal(h.dot.hidden, true);
    assert.deepEqual(h.reveal.indices, { h: 1, v: 2 });
    h.receive({ coordinateSpace: 'slide', slideIndices: { h: 1, v: 2 } });
    assert.equal(h.dot.hidden, false);
    h.slide(1, 3);
    assert.equal(h.dot.hidden, true);
    h.flush(); assert.equal(h.messages.length, 0);
    h.move(400, 200); h.flush();
    assert.equal(h.dot.hidden, false);
    h.plugin.destroy();
    h.flush();
  });

  test(`${file}: remote coordinates reproject after resize/layout without echoes`, () => {
    const h = harness(file);
    h.receive({ coordinateSpace: 'slide', slideIndices: { h: 1, v: 2 } });
    h.resize({ left: 30, top: -40, width: 400, height: 800 });
    h.flush();
    assert.equal(h.dot.style.transform, 'translate(130px, 560px)');
    assert.equal(h.messages.length, 0);
    h.slide(2, 0);
    h.resize({ left: 0, top: 0, width: 600, height: 300 });
    h.flush();
    assert.equal(h.dot.hidden, true);
    assert.equal(h.messages.length, 0);
    h.plugin.destroy(); h.flush();
  });

  test(`${file}: malformed coordinates are ignored`, () => {
    const h = harness(file);
    h.receive({ x: 'not-a-number', coordinateSpace: 'slide' });
    assert.equal(h.dot.hidden, true);
    h.flush(); assert.equal(h.messages.length, 0);
  });
}

test('canonical and packaged plugin copies remain identical', () => {
  assert.equal(fs.readFileSync(path.join(root, paths[0]), 'utf8'),
    fs.readFileSync(path.join(root, paths[1]), 'utf8'));
});
