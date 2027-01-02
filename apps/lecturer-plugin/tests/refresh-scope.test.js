import test from 'node:test';
import assert from 'node:assert/strict';
import { refreshScope } from '../src/refresh-scope.js';
import { OutlineControls } from '../src/outline-controls.js';
import { StyleController } from '../src/style-engine.js';
import { AuthoringController } from '../src/authoring-controller.js';
import { LogseqGateway } from '../src/api.js';

const uuid = (id) => '11111111-2222-4333-8444-' + String(id).padStart(12, '0');
const identity = (id) => ({ id, uuid: uuid(id) });
const paragraph = (id, parent = 1) => ({
  ...identity(id),
  parent: identity(parent),
  page: identity(1),
  order: 'a' + id,
  title: 'Text',
  rawTitle: 'Text',
  refsCount: 0,
  'hasChildren?': false,
  classPropertyIdents: [],
  positionedProperties: {},
});
const page = { ...paragraph(1), name: 'notes', tags: [{ id: 4, ident: 'logseq.class/Page' }] };
delete page.parent;
delete page.page;
delete page.order;
const scope = (...blocks) => refreshScope({ blocks, txData: [] });

test('Edit lecture accepts a complete ordinary move including the Page row', () => {
  const move = scope(paragraph(3, 2), page, { ...paragraph(2), 'hasChildren?': true });
  assert.equal(move.plain, true);
  assert.deepEqual([...move.ids], [3, 1, 2]);
  const row = paragraph(3);
  for (const extra of [
    { refsCount: 1 },
    { order: null },
    { parent: null },
    { tags: [{ id: 7 }] },
    { rawTitle: 'link' },
    { ident: 'a/b' },
    { classPropertyIdents: ['x'] },
    { positionedProperties: { x: 1 } },
    { 'hasChildren?': undefined },
    { unknown: true },
    { uuid: 'invalid' },
  ]) {
    assert.equal(scope(page, { ...row, ...extra }), null);
  }
  for (const patch of [
    { txData: [[1]] },
    { deletedBlockUuids: [uuid(2)] },
    { 'deleted-block-uuids': [uuid(2)] },
    { blocks: [row, row] },
    { blocks: [{ id: 1 }] },
    { blocks: [] },
  ]) {
    assert.equal(refreshScope({ blocks: [row], ...patch }), null);
  }
  assert.equal(refreshScope({ blocks: [row] }, new Set([row.uuid])), null);
});

function fixture() {
  const data = [page, paragraph(2), paragraph(3), paragraph(5, 3), paragraph(6)];
  const calls = { blocks: [], catalogue: 0, edges: 0 };
  const hosts = data.map((row) => ({ getAttribute: () => row.uuid, isConnected: true, closest: () => null }));
  const inv = { tags: new Map([['slide', identity(9)]]), properties: new Map(), choices: new Map() };
  const gateway = {
    graphToken: async () => 'graph',
    parentEdges: async () => {
      calls.edges++;
      return [];
    },
    allProperties: async () => {
      calls.catalogue++;
      return [];
    },
    pullMany: async () => [identity(9)],
    blocks: async (ids) => {
      calls.blocks.push(ids);
      return data.filter((row) => ids.includes(row.uuid));
    },
    pull: async (id) => data.find((row) => row.id === id),
  };
  const controls = new OutlineControls({
    gateway,
    installer: { busy: false },
    getRuntime: async () => inv,
    schema: { tags: [], properties: [] },
    settings: () => ({ inlineControls: true }),
    hostDocument: { querySelectorAll: () => hosts },
  });
  controls.guides = { refresh() {}, clear() {} };
  return { controls, calls, inv, data, gateway };
}

for(const parent of ['slide','group','browser'])test('a new plain paragraph under a '+parent+' is checked for a Block action', async () => {
  const { controls } = fixture();
  await controls.refresh();
  controls.assignTag = () => {};
  controls.inventory.inv.properties.set('structure', identity(202));
  controls.modelCache.get(uuid(2)).model = { types: [parent] };
  const row = paragraph(12, 2);
  assert.equal(controls.dataChanged(scope(row)), true);
  assert.equal(controls.modelCache.has(row.uuid), false);
});

test('Edit lecture rechecks only changed rows and their dependants and forgets definitions on invalidation', async () => {
  const { controls, calls, data } = fixture();
  await controls.refresh();
  assert.equal(controls.modelCache.size, 5);
  data[2] = { ...paragraph(3, 2), 'hasChildren?': true };
  controls.dataChanged(scope(data[2], page, { ...data[1], 'hasChildren?': true }));
  await controls.refresh();
  assert.deepEqual(calls.blocks.at(-1), [uuid(5)]);
  assert.equal(calls.edges, 1);
  assert.equal(calls.catalogue, 1);
  const previous = calls.blocks.length;
  assert.equal(controls.dataChanged(scope(paragraph(6))), false);
  await controls.refresh();
  assert.equal(calls.blocks.length, previous);
  controls.dataChanged(null);
  await controls.refresh();
  assert.equal(calls.catalogue, 2);
  assert.equal(calls.edges, 2);
});

test('verified absence needs no catalogue and external schema changes resume discovery', async () => {
  const { controls, inv, calls } = fixture();
  inv.tags.clear();
  await controls.refresh();
  assert.equal(controls.dataChanged(scope(paragraph(2))), false);
  await controls.refresh();
  assert.deepEqual(calls, { blocks: [], catalogue: 0, edges: 0 });
  inv.tags.set('slide', identity(9));
  controls.dataChanged(scope({ ...identity(9), ident: 'plugin.class.logseq-lecturer/llSlide' }));
  await controls.refresh();
  assert.equal(calls.catalogue, 1);
  assert.equal(controls.modelCache.size, 5);
});

test('ordinary events cannot mask native tag removals and pending defaults', () => {
  const c = new AuthoringController({ installer: { busy: false } });
  c.baselineGraph = 'g';
  const event = { blocks: [paragraph(3)] };
  c.notify(event, scope(...event.blocks));
  assert.equal(c.pending.size, 0);
  c.snapshots.set(3, { ...identity(3), tags: [9], type: [] });
  c.notify(event, scope(...event.blocks));
  assert.ok(c.pending.has(3));
  c.dispose();
});

test('styles skip unrelated work, confirm tagged text by projection and recover from tag removal', async () => {
  const { gateway, inv } = fixture();
  const tag = { ...identity(9), ident: 'plugin.class.logseq-lecturer/llSlide' };
  let full = 0,
    partial = 0,
    rows = [{ ...identity(3), tags: [{ id: 9 }] }];
  gateway.taggedNodes = async () => {
    full++;
    return rows;
  };
  gateway.blocks = async (ids, { attributes }) => {
    partial++;
    assert.deepEqual(ids, [uuid(3)]);
    assert.deepEqual(attributes, ['block/uuid', 'block/tags']);
    return rows;
  };
  const c = new StyleController(
    { provideStyle() {} },
    gateway,
    { properties: [], tags: [{ key: 'slide', parents: [] }] },
    { tags: { slide: {} } },
    async () => inv,
    () => ({ enableStyles: true })
  );
  try {
    await c.refresh();
    assert.equal(full, 1);
    c.dataChanged(scope(paragraph(2)));
    assert.equal(c.timer, null);
    c.dataChanged(scope({ ...paragraph(3), tags: [tag] }));
    c.isBusy = () => true;
    await c.refresh();
    assert.deepEqual([partial, full], [0, 1]);
    assert.deepEqual([...c.projection.pending], [uuid(3)]);
    c.isBusy = () => false;
    await c.refresh();
    assert.deepEqual([partial, full], [1, 1]);
    rows = [];
    c.dataChanged(scope(paragraph(3)));
    await c.refresh();
    assert.equal(full, 2);
    assert.equal(c.projection.rows.size, 0);
  } finally {
    c.dispose();
  }
});

test('the native style projection limits UUID reads and validates attributes', async () => {
  const queries = [];
  const gateway = new LogseqGateway({
    DB: {
      datascriptQuery: async (query) => {
        queries.push(query);
        return [];
      },
    },
  });
  await gateway.blocks([uuid(5)], { attributes: ['block/uuid', 'block/tags'] });
  assert.match(queries[0], /\[:db\/id :block\/uuid :block\/tags\]/);
  await assert.rejects(gateway.blocks([uuid(5)], { attributes: ['unknown]'] }), /Unsafe/);
  assert.equal(queries.length, 1);
});

test('the editor comparison rejects a dropped character, a different UUID and incorrect nesting', async () => {
  const { retained } = await import('./e2e/editor/retention.mjs');
  const states = ['Enter', 'Tab', 'Shift+Tab', 'Tab', 'Shift+Tab'].map((key, i) => [
    key,
    200,
    'TEXTAREA',
    uuid(3),
    String(i % 2),
    'test',
  ]);
  const actions = states.map(() => ({ frame: 180 }));
  assert.ok(retained(states, actions, 0, uuid(2)));
  for (const [field, value] of [
    [5, 'tes'],
    [3, uuid(6)],
    [4, '0'],
    [4, null],
    [2, 'BODY'],
  ]) {
    const broken = structuredClone(states);
    broken[3][field] = value;
    assert.equal(retained(broken, actions, 0, uuid(2)), false);
  }
});

test('typing during definition discovery shares the read, while a graph switch supersedes it', async () => {
  const { controls, gateway, inv } = fixture();
  let resolve,
    reads = 0;
  gateway.allProperties = () => {
    reads++;
    return new Promise((done) => {
      resolve = done;
    });
  };
  const first = controls.readSnapshot();
  while (!resolve) await new Promise((r) => setImmediate(r));
  controls.dataChanged(scope(paragraph(3)));
  const next = controls.readSnapshot();
  await new Promise((r) => setImmediate(r));
  assert.equal(reads, 1);
  resolve([]);
  assert.equal(await first, null);
  assert.equal((await next).inv.tags, inv.tags);
  controls.dataChanged();
  resolve = null;
  const late = controls.readSnapshot();
  while (!resolve) await new Promise((r) => setImmediate(r));
  controls.dataChanged();
  resolve([]);
  assert.equal(await late, null);
  assert.equal(controls.inventory, null);
  gateway.allProperties = async () => {
    throw Error('catalogue unavailable');
  };
  await assert.rejects(controls.readSnapshot(), /catalogue unavailable/);
  gateway.allProperties = async () => [];
  assert.ok(await controls.readSnapshot());
});

test('opening a note creates a native references view without changing definitions', () => {
  const system = { ...page, name: '$$$views', 'builtIn?': true, 'hide?': true };
  const view = {
    ...paragraph(11),
    featureType: 'unlinked-references',
    viewFor: identity(10),
    groupByProperty: { ident: 'block/page' },
    type: { ident: 'logseq.property.view/type.list' },
    'sortGroupsDesc?': true,
  };
  assert.ok(scope(system, view).plain);
  assert.ok(scope(view, system).plain);
  assert.equal(scope(view), null);
  assert.equal(scope(view, { ...system, 'builtIn?': false }), null);
  assert.equal(scope({ ...view, parent: identity(5) }, system), null);
  assert.equal(scope({ ...view, extra: 'unknown' }, system), null);
  assert.equal(scope({ ...view, tags: [identity(9)] }, system), null);
});

test('ordinary edits do not starve a cold style projection or hide a concurrent removal', async () => {
  for (const removed of [false, true]) {
    const { gateway, inv } = fixture();
    let release;
    gateway.taggedNodes = () =>
      new Promise((resolve) => {
        release = resolve;
      });
    const c = new StyleController(
      { provideStyle() {} },
      gateway,
      { properties: [], tags: [{ key: 'slide', parents: [] }] },
      { tags: { slide: {} } },
      async () => inv,
      () => ({ enableStyles: true })
    );
    try {
      const pending = c.refresh();
      while (!release) await new Promise((r) => setImmediate(r));
      c.dataChanged(scope(paragraph(3)));
      release([{ ...identity(removed ? 3 : 2), tags: [{ id: 9 }] }]);
      await pending;
      if (removed) {
        assert.ok(c.timer);
        assert.equal(c.lastCss, null);
      } else {
        assert.ok(c.projection.rows.has(uuid(2)));
        assert.equal(c.timer, null);
      }
    } finally {
      c.dispose();
    }
  }
});

test('a move reporting a Slide parent reuses other models only after native confirmation', async () => {
  for (const changed of [false, true]) {
    const { controls, calls, gateway } = fixture();
    await controls.refresh();
    const tag = { ...identity(9), ident: 'plugin.class.logseq-lecturer/llSlide' };
    const parent = { ...paragraph(2), tags: [tag] };
    const event = scope(paragraph(3, 2), parent);
    assert.deepEqual([...event.tagged], [parent.uuid]);
    const entry = controls.modelCache.get(parent.uuid);
    entry.model = { node: parent };
    const original = gateway.blocks;
    gateway.blocks = async (ids) => {
      if (ids.length === 1 && ids[0] === parent.uuid) {
        calls.blocks.push(ids);
        return [{ ...parent, updatedAt: 123, ...(changed ? { order: 'b1' } : {}) }];
      }
      return original(ids);
    };
    assert.ok(controls.dataChanged(event));
    await controls.readSnapshot();
    assert.deepEqual(calls.blocks.at(-1), [parent.uuid]);
    assert.equal(controls.modelCache.has(uuid(6)), !changed);
    const child = controls.modelCache.get(uuid(3));
    if (changed) assert.equal(child, undefined);
    else {
      assert.equal(child.model, null);
      assert.equal(child.facts.parent, parent.id);
    }
    assert.equal(calls.catalogue, 1);
  }
});

test('a Slide move skips only verified plain children and still checks the tagged parent', async () => {
  for (const [patch, skip] of [
    [{}, true],
    [{ title: '~~~js', rawTitle: '~~~js' }, false],
    [{ refsCount: 1 }, false],
    [{ title: 'partial' }, false],
    [{ parent: identity(99) }, false],
  ]) {
    const { controls, gateway, calls } = fixture();
    await controls.refresh();
    const slide = {
      ...paragraph(2),
      tags: [{ ...identity(9), ident: 'plugin.class.logseq-lecturer/llSlide' }],
    };
    controls.modelCache.get(slide.uuid).model = { node: slide };
    const child = { ...paragraph(12, 2), ...patch };
    const read = gateway.blocks;
    gateway.blocks = async (ids) => {
      const rows = await read(ids);
      return rows.map((row) => row.id === slide.id ? slide : row);
    };
    assert.equal(controls.dataChanged(scope(child, slide)), true);
    await controls.readSnapshot();
    if (skip) {
      assert.deepEqual(calls.blocks.slice(1), [[slide.uuid]]);
      assert.equal(controls.modelCache.get(child.uuid).model, null);
    } else {
      assert.equal(controls.modelCache.has(child.uuid), false);
    }
  }
});

test('a remote reference invalidates a negative decision inside a Slide without touching unrelated hosts', async () => {
  const { controls, calls, data, gateway } = fixture();
  const remoteSlide = { ...paragraph(7), tags: [identity(9)] };
  data[2] = { ...paragraph(3, 7), refs: [identity(8)] };
  gateway.pull = async (id) => (id === 7 ? remoteSlide : data.find((row) => row.id === id));
  gateway.pullMany = async (ids) => ids.map(identity);
  await controls.refresh();
  const entry = controls.modelCache.get(uuid(3));
  assert.equal(entry.model, null);
  assert.ok(entry.parents.has(7));
  assert.ok(entry.references.has(8));
  controls.dataChanged(scope(paragraph(8)));
  await controls.refresh();
  assert.deepEqual(calls.blocks.at(-1), [uuid(3)]);
  controls.dataChanged(scope(paragraph(7)));
  await controls.refresh();
  assert.deepEqual(calls.blocks.at(-1), [uuid(3), uuid(5)]);
  assert.equal(calls.catalogue, 1);
});

test('a superseded block batch cannot replace the result from a later revision', async () => {
  const { controls, gateway } = fixture();
  const read = gateway.blocks;
  let release;
  gateway.blocks = () =>
    new Promise((resolve) => {
      release = resolve;
    });
  const slow = controls.refresh();
  while (!release) await new Promise((resolve) => setImmediate(resolve));
  controls.dataChanged(scope(paragraph(3)));
  gateway.blocks = read;
  await controls.refresh();
  const current = controls.modelCache.get(uuid(3));
  assert.equal(current.facts.title, 'Text');
  release([{ ...paragraph(3), title: 'stale' }]);
  await slow;
  assert.equal(controls.modelCache.get(uuid(3)), current);
  assert.equal(controls.jobs.size, 0);
});

test('overlapping refreshes consume just one retry for the same timed-out native batch', async () => {
  const { controls, gateway } = fixture();
  controls.onMessage = () => {};
  let abort;
  gateway.blocks = () =>
    new Promise((_, reject) => {
      abort = () => reject(new Error('DB.datascriptQuery did not respond within 8000 ms.'));
    });
  const pending = Array.from({ length: 5 }, () => controls.refresh());
  try {
    await new Promise((resolve) => setImmediate(resolve));
    abort();
    await Promise.all(pending);
    assert.ok(controls.timer);
    assert.equal(controls.busyRetries, 1);
    assert.equal(controls.modelCache.size, 0);
  } finally {
    clearTimeout(controls.timer);
  }
});

test('plain text needs no model read, but markup and missing parents still require discovery', async () => {
  const { controls, calls } = fixture();
  await controls.refresh();
  const previous = calls.blocks.length;
  for (const text of ['An edit', 'Öffnen 2', '']) {
    assert.equal(controls.dataChanged(scope({ ...paragraph(6), title: text, rawTitle: text })), false);
  }
  assert.equal(controls.dataChanged(scope(paragraph(10, 6))), false);
  assert.equal(controls.dataChanged(scope(paragraph(10), page)), false);
  assert.equal(calls.blocks.length, previous);
  assert.equal(controls.dataChanged(scope(paragraph(11, 99))), true);
  for (const text of ['~~~js', '![img](test.png)', '|a|b|\n|-|-|', '<video>', '{{renderer :drawio}}']) {
    assert.ok(controls.dataChanged(scope({ ...paragraph(6), title: text, rawTitle: text })));
  }
});

test('only an unchanged complete tagged post-image can bypass the native defaults check', () => {
  const c = new AuthoringController({ installer: { busy: false } });
  c.baselineGraph = 'g';
  const tag = { ...identity(9), ident: 'plugin.class.logseq-lecturer/llSlide' };
  const slide = { ...paragraph(3), tags: [tag] };
  const notify = (row) => c.notify({ blocks: [row] }, scope(row));
  try {
    c.snapshots.set(3, { ...identity(3), tags: [9], type: [] });
    notify(slide);
    assert.equal(c.pending.size, 0);
    notify({ ...slide, block_type: 1 });
    assert.ok(c.pending.has(3));
    c.pending.clear();
    c.snapshots.delete(3);
    notify(slide);
    assert.ok(c.pending.has(3));
  } finally {
    c.dispose();
  }
});

test('a tagged baseline is complete, revision-checked and limited to the same graph and projection', async () => {
  const { controls, gateway } = fixture();
  const slide = { ...paragraph(7), tags: [identity(9)] };
  gateway.taggedNodes = async () => ['fallback'];
  const stale = controls.beginBaseline();
  controls.dataChanged(null);
  stale('graph', [9], [slide]);
  assert.ok(!controls.baseline);
  controls.beginBaseline()('other', [9], [slide]);
  assert.deepEqual(await (await controls.readSnapshot()).reads.taggedNodes([9]), ['fallback']);
  controls.dataChanged(null);
  controls.beginBaseline()('graph', [9], [slide]);
  const { reads } = await controls.readSnapshot();
  assert.deepEqual(await reads.taggedNodes([9]), [slide]);
  assert.deepEqual(await reads.taggedNodes([9], { attributes: ['block/tags'] }), ['fallback']);
  assert.deepEqual(await reads.taggedNodes([9, 20]), ['fallback']);
  assert.deepEqual(await reads.pullMany([7]), [slide]);
  controls.dataChanged(scope(paragraph(7)));
  assert.deepEqual(await (await controls.readSnapshot()).reads.taggedNodes([9]), ['fallback']);
  controls.beginBaseline()('graph', [9], [slide, slide]);
  assert.ok(!controls.baseline);
});

test('only an ordinary native Journal with its day keeps discovery valid', () => {
  const journal = { ...page, tags: [{ id: 8, ident: 'logseq.class/Journal' }], journalDay: 20261227 };
  assert.ok(scope(journal).plain);
  assert.equal(scope({ ...journal, journalDay: undefined }), null);
  assert.equal(scope({ ...journal, tags: [...journal.tags, identity(9)] }), null);
  assert.equal(scope({ ...journal, customField: true }), null);
  assert.equal(scope({ ...page, journalDay: 20261227 }), null);
});

test('a read-only exclusive check during discovery cannot strand visible hosts', async () => {
  const { controls, gateway } = fixture();
  const read = gateway.blocks;
  let next;
  controls.schedule = (delay, data) => {
    next = [delay, data];
  };
  gateway.blocks = async (ids) => {
    controls.installer.busy = true;
    return read(ids);
  };
  await controls.refresh();
  assert.deepEqual(next, [220, false]);
  assert.equal(controls.modelCache.size, 0);
  gateway.blocks = read;
  controls.installer.busy = false;
  await controls.refresh();
  assert.equal(controls.modelCache.size, 5);
});

test('only disjoint ordinary identities may intervene during the initial tagged read', () => {
  const { controls } = fixture();
  const slide = { ...paragraph(7), tags: [identity(9)] };
  const stale = controls.beginBaseline();
  controls.dataChanged(scope(paragraph(7)));
  stale('graph', [9], [slide]);
  assert.ok(!controls.baseline);
  const current = controls.beginBaseline();
  controls.dataChanged(scope(page));
  current('graph', [9], [slide]);
  assert.equal(controls.baseline.byUuid.get(slide.uuid), slide);
});

test('a moving child reports the Slide class property names even with no native request', () => {
  const c = new AuthoringController({ installer: { busy: false } });
  c.baselineGraph = 'g';
  c.typeIdent = 'plugin.property.logseq-lecturer/type';
  const tag = { ...identity(9), ident: 'plugin.class.logseq-lecturer/llSlide' };
  const slide = {
    ...paragraph(3),
    tags: [tag],
    classPropertyIdents: ['plugin.property.logseq-lecturer/layout'],
  };
  const move = (overrides) => {
    const blocks = [paragraph(6, 3), { ...slide, ...overrides }];
    c.notify({ blocks }, scope(...blocks));
  };
  try {
    c.snapshots.set(3, { ...identity(3), tags: [9], type: [] });
    move({});
    assert.equal(c.pending.size, 0);
    for (const extra of [
      { classPropertyIdents: [c.typeIdent] },
      { classPropertyIdents: ['other/type'] },
      { positionedProperties: { type: 1 } },
      { [c.typeIdent]: 2 },
    ]) {
      move(extra);
      assert.ok(c.pending.has(3));
      c.pending.clear();
    }
    c.notify({ blocks: [slide] }, scope(slide));
    assert.ok(c.pending.has(3));
  } finally {
    c.dispose();
  }
});

test('a Slide reported during movement needs full verification before reuse across pages', async () => {
  for (const changed of [false, true]) {
    const { controls, gateway } = fixture();
    const slide = {
      ...paragraph(7),
      tags: [{ ...identity(9), ident: 'plugin.class.logseq-lecturer/llSlide' }],
    };
    controls.beginBaseline()('graph', [9], [slide]);
    await controls.readSnapshot();
    controls.modelCache.set(slide.uuid, {
      uuid: slide.uuid,
      model: { node: slide },
      references: new Set(),
      parents: new Set(),
    });
    const rows = [paragraph(6, 7), slide];
    controls.dataChanged(scope(...rows));
    let checked;
    gateway.blocks = async (ids) => {
      checked = ids;
      return [changed ? { ...slide, order: 'a9' } : slide];
    };
    const next = await controls.readSnapshot();
    assert.deepEqual(checked, [slide.uuid]);
    assert.equal(Boolean(next.reads.baseline), !changed);
    assert.equal(controls.modelCache.has(slide.uuid), !changed);
  }
});

test('during priming a new ordinary Journal does not acquire the authoring lock but a tag still queues', () => {
  const authoring = new AuthoringController({ installer: { busy: false } });
  authoring.priming = Promise.resolve();
  const journal = { ...page, tags: [{ id: 8, ident: 'logseq.class/Journal' }], journalDay: 20261227 };
  const slide = { ...paragraph(3), tags: [{ ...identity(9), ident: 'plugin.class.logseq-lecturer/llSlide' }] };
  try {
    authoring.notify({ blocks: [journal] }, scope(journal));
    assert.equal(authoring.pending.size, 0);
    authoring.notify({ blocks: [slide] }, scope(slide));
    assert.deepEqual([...authoring.pending.keys()], [3]);
  } finally {
    authoring.dispose();
  }
});

test('a late scroll defers the pending DOM read until the last window settles', async (t) => {
  const { controls } = fixture();
  await controls.readSnapshot();
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const scans = [];
  controls.refresh = (all = true) => scans.push([Date.now(), all]);
  controls.scheduleDOM();
  t.mock.timers.tick(12);
  controls.lastScroll = Date.now();
  t.mock.timers.tick(4);
  t.mock.timers.tick(240);
  controls.lastScroll = Date.now();
  t.mock.timers.tick(56);
  t.mock.timers.tick(243);
  assert.deepEqual(scans, []);
  t.mock.timers.tick(1);
  assert.deepEqual(scans, [[1556, true]]);
  assert.equal(controls.scrollDeadline, null);
});

test('continuous scrolling bounds discovery without blocking active hosts', async (t) => {
  const { controls } = fixture();
  await controls.readSnapshot();
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const scans = [];
  controls.refresh = () => scans.push(Date.now());
  for (let i = 0; i < 3; i++) {
    controls.lastScroll = Date.now();
    assert.ok(controls.deferScrollingWindow());
    assert.equal(controls.scrollDeadline, 1750);
    t.mock.timers.tick(240);
  }
  assert.deepEqual(scans, []);
  t.mock.timers.tick(30);
  assert.deepEqual(scans, [1750]);
  assert.equal(controls.scrollDeadline, null);
  controls.lastScroll = Date.now();
  controls.pendingAuto.set(uuid(2), {});
  assert.equal(controls.deferScrollingWindow(), false);
  controls.pendingAuto.clear();
  controls.states.set({}, {});
  assert.equal(controls.deferScrollingWindow(), false);
  controls.states.clear();
  controls.lastScroll -= 1000;
  assert.equal(controls.deferScrollingWindow(), false);
});

test('switching graphs cancels the previous scroll and permits fresh discovery', async (t) => {
  const { controls } = fixture();
  await controls.readSnapshot();
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const scans = [];
  controls.refresh = () => scans.push(Date.now());
  controls.lastScroll = Date.now();
  assert.ok(controls.deferScrollingWindow());
  t.mock.timers.tick(100);
  controls.invalidate();
  assert.equal(controls.scrollDeadline, null);
  assert.equal(controls.deferScrollingWindow(), false);
  await controls.readSnapshot();
  controls.lastScroll = Date.now();
  assert.ok(controls.deferScrollingWindow());
  t.mock.timers.tick(200);
  assert.deepEqual(scans, []);
  t.mock.timers.tick(20);
  assert.deepEqual(scans, [1320]);
  t.mock.timers.tick(80);
  assert.deepEqual(scans, [1320, 1400]);
});
