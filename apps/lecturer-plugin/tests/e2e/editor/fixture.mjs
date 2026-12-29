import { withHost } from '../runtime.mjs';
import { initializeGraph, call } from '../host.mjs';
import { entityUuid, resolveSchema } from '../../../src/model.js';
import definition from '../../../config/schema.js';
import { setTimeout as wait } from 'node:timers/promises';
import fs from 'node:fs';
const ids = {};
const schema = await resolveSchema(definition);
await withHost(
  async (c) => {
    await c.app.context().route('http://127.0.0.1:12316/**', (r) => r.abort());
    let { frame: f, host } = await initializeGraph(c);
    const sdk = (cmd, ...args) => call(f, 'Editor', cmd, ...args);
    const tag = async (id, key) => sdk('addBlockTag', id, schema.tags.find((t) => t.key === key).uuid);
    await f.evaluate(() =>
      window.logseq.updateSettings({ inlineControls: false, nativeAuthoring: false, enableStyles: false })
    );
    for (const [name, count, slides] of [
      ['Homebase', 3, 0],
      ['Notes', 50, 0],
      ['Longnotes', 300, 0],
      ...(process.argv.includes('mixed')
        ? [
            ['Seminar', 50, 10],
            ['Course', 300, 30],
          ]
        : []),
    ]) {
      const page = entityUuid(
        (await sdk('getPage', name)) ||
          (await sdk('createPage', name, {}, { createFirstBlock: false, redirect: false }))
      );
      if (slides) await tag(page, 'publication');
      let blocks = await sdk('getPageBlocksTree', page);
      console.log('Page', name, page, blocks?.length);
      if (!blocks?.length) {
        const items = Array.from({ length: slides || count }, (_, i) => ({
          content: name + ' entry ' + (i + 1) + ' about planning this week and checking results.',
          ...(slides
            ? {
                children: Array.from({ length: count / slides - 1 }, (_, j) => ({
                  content:
                    name + ' topic ' + (i + 1) + '.' + (j + 1) + ' with details and follow-up questions.',
                })),
              }
            : {}),
        }));
        for (let i = 0; i < items.length; i += 40) {
          await sdk('insertBatchBlock', page, items.slice(i, i + 40), { sibling: false, end: true });
        }
        blocks = await sdk('getPageBlocksTree', page);
      }
      console.log(name, blocks?.length, JSON.stringify(blocks?.[0])?.slice(0, 480));
      if (blocks?.length !== (slides || count)) throw Error('wrong block count');
      if (slides)
        for (const [i, b] of blocks.entries()) {
          if (b.children.length !== count / slides - 1) throw Error('wrong child count');
          await tag(entityUuid(b), 'slide');
          if (i % 10 === 9) console.log('tagged', i + 1);
        }
      ids[name] = {
        page,
        first: entityUuid(blocks[0]),
        slideIds: slides ? blocks.map(entityUuid) : [],
        edit: entityUuid(slides ? blocks[0].children[0] : blocks[1]),
        last: entityUuid(blocks.at(-1)),
        count,
        slides,
      };
      fs.writeFileSync('ids.json', JSON.stringify(ids, null, 2));
    }
    await f.evaluate(() => {
      window.logseq.updateSettings({ inlineControls: true, nativeAuthoring: true, enableStyles: true });
      window.logseq.hideMainUI();
    });
    for (const name of ['Notes', 'Homebase']) {
      await call(f, 'App', 'pushState', 'page', { name: ids[name].page });
      await wait(2500);
      console.log(
        'URL',
        c.page.url(),
        await c.page.evaluate(
          (id) => [
            innerWidth,
            innerHeight,
            document.querySelector('.ls-block[blockid="' + id + '"]')?.outerHTML.slice(0, 2500),
          ],
          ids[name].edit
        )
      );
      ids[name].hash = new URL(c.page.url()).hash;
    }
    fs.writeFileSync('ids.json', JSON.stringify(ids, null, 2));
  },
  { name: 'fixture', trace: false }
);
