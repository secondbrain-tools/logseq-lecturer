import { prepare, withHost, writeJson, outputRoot } from './runtime.mjs';
import path from 'node:path';
import { initializeGraph, call } from './host.mjs';
import { probeNative } from './probe.mjs';
import { captureNativeFixtures } from './fixtures.mjs';

const command = process.argv[2];
try {
  if (command === 'prepare') console.log(JSON.stringify(await prepare(), null, 2));
  else if (['init', 'start', 'probe', 'fixtures'].includes(command)) {
    await withHost(async ({ page, app, config }) => {
      if (command === 'probe') return probeNative({ page, app, config });
      if (command === 'fixtures') return captureNativeFixtures({ page, app, config });
      console.log('Launched isolated Logseq:', config.executablePath);
      const ready = await initializeGraph({ page, app, config });
      console.log('NATIVE HOST:', JSON.stringify({ graph: ready.graph, host: ready.host, build: ready.build }));
      console.log('APP INFO:', JSON.stringify(await call(ready.frame, 'App', 'getAppInfo')));
      await page.screenshot({ path: path.join(outputRoot, 'initial.png') });
      const state = await page.locator('body').innerText();
      console.log(state);
      const dom = await page.evaluate(() => ({
        shadow: [...document.querySelectorAll('*')].filter(e => e.shadowRoot).map(e => ({ id: e.id, html: e.shadowRoot.innerHTML })),
        globals: Object.keys(window).filter(k => /logseq|frontend|apis|plugin/i.test(k)),
        api: Object.keys(window.logseq?.api || {}),
        sdk: Object.keys(window.logseq?.sdk || {}),
        links: [...document.querySelectorAll('a,button')].map(e => ({ text: e.innerText, label: e.getAttribute('aria-label'), title: e.title })),
      }));
      await writeJson(path.join(outputRoot, 'initial-state.json'), { text: state, frames: page.frames().map(f => f.url()), ...dom });
      if (command === 'init') {
        await writeJson(path.join(outputRoot, 'initialized.json'), { inputFingerprint: config.inputFingerprint,
          graph: ready.graph, host: ready.host, extensionBuild: ready.build,
          remaining: ['Run npm test to verify restart and UUID persistence.'] });
        console.log('Native DB graph initialized.');
      }
      if (command === 'start') {
        console.log('Close the Logseq window or press Ctrl-C to stop.');
        await new Promise(resolve => {
          process.once('SIGINT', resolve); process.once('SIGTERM', resolve); app.once('close', resolve);
        });
      }
    }, { name: command, server: ['probe', 'fixtures'].includes(command) });
  } else throw new Error('Usage: node cli.mjs prepare|init|start|probe|fixtures');
} catch (error) { console.error(error.stack); process.exitCode = 1; }
