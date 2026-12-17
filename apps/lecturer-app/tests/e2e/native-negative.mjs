import transit from 'transit-js';
import { call } from './host.mjs';
import { fixtureUuid } from './native-schema.mjs';
import { uuidOf } from './seed.mjs';
import assert from 'node:assert/strict';

/** Exercise the official native import API, never a raw transaction/DB patch. */
export async function observeNegativeEmbeds(frame) {
  const name = 'Migration Fixture Negative Embeds';
  let page = await call(frame, 'Editor', 'getPage', name);
  if (!page) page = await call(frame, 'Editor', 'createPage', name, {}, { createFirstBlock: false, redirect: false });
  const kw = transit.keyword, map = entries => transit.map(entries.flat());
  const pageData = blocks => map([
    [kw('page'), map([[kw('block/uuid'), transit.uuid(uuidOf(page))],
      [kw('block/title'), name], [kw('build/keep-uuid?'), true]])],
    [kw('blocks'), blocks],
  ]);
  const encode = blocks => transit.writer('json').write(map([[kw('pages-and-blocks'), [pageData(blocks)]]]));
  const controlUuid = await fixtureUuid('negative.import-control');
  const controlPayload = encode([map([[kw('block/uuid'), transit.uuid(controlUuid)],
    [kw('build/keep-uuid?'), true], [kw('block/title'), 'Benign native import control']])]);
  await call(frame, 'Editor', 'importEdn', controlPayload);
  const controlRaw = await call(frame, 'DB', 'datascriptQuery',
    `[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${controlUuid}"]]`);
  assert.equal(controlRaw.length, 1, 'The same native import envelope must accept a benign positive control');
  const cases = [];
  for (const [kind, names, links] of [['self', ['negative.self'], [0]], ['cycle', ['negative.a', 'negative.b'], [1, 0]]]) {
    const uuids = await Promise.all(names.map(fixtureUuid));
    const blocks = uuids.map((uuid, index) => map([
      [kw('block/uuid'), transit.uuid(uuid)], [kw('build/keep-uuid?'), true], [kw('block/title'), ''],
      [kw('block/link'), [kw('block/uuid'), transit.uuid(uuids[links[index]])]],
    ]));
    const payload = encode(blocks);
    let error = null;
    try { await call(frame, 'Editor', 'importEdn', payload); }
    catch (failure) { error = failure.message; }
    const raw = [];
    for (const uuid of uuids) raw.push(...await call(frame, 'DB', 'datascriptQuery',
      `[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${uuid}"]]`));
    cases.push({ kind, provenance: 'observed official Editor.importEdn response and native DB reads',
      method: 'Editor.importEdn', payload, authoredUuids: uuids, error, raw,
      outcome: error ? 'host rejected native import attempt; see exact error' : 'host accepted native negative links' });
  }
  return { pageUuid: uuidOf(page), positiveControl: { payload: controlPayload, raw: controlRaw }, cases };
}
