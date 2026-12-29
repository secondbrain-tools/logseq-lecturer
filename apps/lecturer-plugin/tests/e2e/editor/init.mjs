import { installSchema } from './install.mjs';
import { withHost } from '../runtime.mjs';
import { initializeGraph } from '../host.mjs';
import { setTimeout as wait } from 'node:timers/promises';
await withHost(
  async (c) => {
    await c.app.context().route('http://127.0.0.1:12316/**', (r) => r.abort());
    let { frame: f, host } = await initializeGraph(c);
    console.log(host);
    await wait(1800);
    await f.evaluate(() => {
      window.logseq.updateSettings({ inlineControls: false, nativeAuthoring: false, enableStyles: false });
    });
    await installSchema(f);
  },
  { name: 'init', trace: false }
);
