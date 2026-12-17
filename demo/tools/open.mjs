#!/usr/bin/env node
// Open the Demo graph: bring the graph in line with its source and leave the
// isolated Logseq open on the page of the tour until its window is closed.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildGraph } from './build-graph.mjs';

/** Builds the Demo graph and resolves when the person closes the Logseq window. */
export async function openGraph({ log = () => {} } = {}) {
  return buildGraph({
    log,
    afterBuild: async (host, report) => {
      const tour = report.publications.find(publication => publication.isPage);
      await host.frame.evaluate(() => window.logseq.hideMainUI());
      if (tour) await host.call('App', 'pushState', 'page', { name: tour.uuid });
      log(`The Demo graph is open at ${report.graph.path}. Close the Logseq window to end.`);
      await new Promise(resolve => {
        host.window.once('close', resolve);
        process.once('SIGINT', resolve);
        process.once('SIGTERM', resolve);
      });
    },
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { await openGraph({ log: line => console.error(line) }); }
  catch (error) { console.error(error.problems ? error.message : error.stack ?? error.message); process.exit(1); }
}
