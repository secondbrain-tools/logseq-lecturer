// Build the Demo graph and Generate the demonstration Lectures in the real,
// isolated Logseq (demo-graph; design § Verification strategy, rows V3 and V4).
// The checks run in a harness profile of their own, so they never touch the graph
// that `npm run demo:graph` builds. The first run in a new profile installs the
// Lecturer schema through Setup; later runs reuse that graph.
import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parse, stringify } from 'yaml';

process.env.LECTURER_DEMO_PROFILE ||= 'lecturer-demo-check';
const { buildGraph } = await import('../build-graph.mjs');
const { generateDemo } = await import('../generate.mjs');
const { defaultSourceDirectory, repositoryRoot, loadSource } = await import('../source.mjs');
const { expectedGraph } = await import('../plan.mjs');
const { withDeck, visitSlides } = await import('../deck.mjs');

const output = path.join(repositoryRoot, 'output/demo-check');
// The lines of a build go to the terminal as they come: a first build takes many
// minutes, and a silent run looks like one that hangs.
const log = line => process.stderr.write(`${line}\n`);

/** Where a Logseq installation of the person who runs the check keeps its profile and its graphs. */
const ownLogseqDirectories = () => [path.join(os.homedir(), 'logseq'), path.join(os.homedir(), '.logseq'), path.join(os.homedir(), '.config/Logseq')];
/** Newest modification time below each of `directories` (null for a missing directory), two levels deep. */
async function modificationTimes(directories) {
  const newest = async (directory, depth) => {
    let time;
    try { time = (await fs.stat(directory)).mtimeMs; } catch { return null; }
    if (depth > 0) for (const entry of await fs.readdir(directory, { withFileTypes: true }).catch(() => [])) {
      if (entry.isSymbolicLink()) continue;
      const below = entry.isDirectory() ? await newest(path.join(directory, entry.name), depth - 1) : (await fs.stat(path.join(directory, entry.name)).catch(() => null))?.mtimeMs;
      if (below > time) time = below;
    }
    return time;
  };
  return Promise.all(directories.map(directory => newest(directory, 2)));
}

test.describe.configure({ mode: 'serial' });

/** The generated Lectures of the generate test, for the tests that open their output. */
let generated = [];

/** Reads one YAML file of a source directory. */
const readYaml = async (directory, file) => parse(await fs.readFile(path.join(directory, file), 'utf8'), { version: '1.1' });
/** Writes an outline file in the YAML version that the source is read in, so that a text such as a date stays a text. */
const writeYaml = (directory, file, value) => fs.writeFile(path.join(directory, file), stringify(value, { version: '1.1' }));
/** Finds the entry with `id` in a list of outline entries. */
function entryById(entries, id) {
  for (const entry of entries ?? []) {
    if (entry.id === id) return entry;
    const found = entryById(entry.children, id);
    if (found) return found;
  }
  return null;
}
/** A copy of the Demo graph source that `change(directory)` may edit; removed afterwards. */
async function withSourceCopy(change, use) {
  const copy = await fs.mkdtemp(path.join(os.tmpdir(), 'lecturer-demo-source-'));
  try {
    await fs.cp(defaultSourceDirectory, copy, { recursive: true });
    await change(copy);
    return await use(copy);
  } finally { await fs.rm(copy, { recursive: true, force: true }); }
}
/** Titles and UUIDs of the blocks below the page with `pageUuid`, read from the open graph. */
const blocksOfPage = (host, pageUuid) => host.query(
  `[:find ?uuid ?title :where [?p :block/uuid #uuid "${pageUuid}"] [?b :block/page ?p] [?b :block/uuid ?uuid] [?b :block/title ?title] (not [?b :logseq.property/created-from-property _])]`);
const CHAPTER_FILE = 'tour/01-what-it-is.yaml';

test('a build writes the source into the isolated graph and reads it back', async () => {
  const source = await loadSource();
  const before = await modificationTimes(ownLogseqDirectories());
  const report = await buildGraph({
    log,
    afterBuild: async host => ({ directories: await host.directories() }),
  });
  // buildGraph throws unless the graph read back equals the source; the report states what it compared.
  // The graph holds the pages of the source and the page "Media library", on which
  // the build keeps each media file once; its blocks are those of the build's plan.
  const planned = expectedGraph(source).nodes;
  expect(report.pages).toBe(source.pages.length + 1);
  expect(report.blocks).toBe(planned.filter(node => !node.isPage).length);
  expect(report.blocks).toBeGreaterThan(source.entries.length - source.pages.length);
  expect(report.schema.status).toBe('Up to date');
  expect(path.basename(report.graph.path)).toBe(source.name);
  expect(report.publications.map(publication => publication.title)).toEqual(expect.arrayContaining(['Logseq Lecturer tour', 'Cheat sheet']));
  // The graph lies in the harness profile of this check, not among the graphs of the person who runs it.
  const cache = path.join(repositoryRoot, 'apps/lecturer-plugin/.cache/logseq-e2e');
  expect(report.graph.path.startsWith(cache + path.sep)).toBe(true);
  expect(report.graph.path).toContain(`-${process.env.LECTURER_DEMO_PROFILE}${path.sep}`);
  for (const directory of ownLogseqDirectories()) expect(report.graph.path.startsWith(directory + path.sep)).toBe(false);
  // The running Logseq process itself names a home and a user-data directory below the cache.
  expect(report.after.directories.home.startsWith(cache + path.sep)).toBe(true);
  expect(report.after.directories.userData.startsWith(cache + path.sep)).toBe(true);
  // Nothing below the person's own Logseq directories was written while the build ran.
  expect(await modificationTimes(ownLogseqDirectories())).toEqual(before);
});

test('a second build finds nothing to change', async () => {
  const report = await buildGraph({ log });
  expect(report.passes).toBe(0);
  expect(report.counts).toEqual({});
});

test('a changed Slide title is updated in place', async () => {
  const source = await loadSource();
  const slide = source.byId.get('what-needs');
  const page = source.byId.get('tour');
  const read = async host => (await blocksOfPage(host, page.uuid)).map(([uuid, title]) => ({ uuid, title }));
  const before = (await buildGraph({ log, afterBuild: read })).after;
  const changed = await withSourceCopy(async copy => {
    const outline = await readYaml(copy, CHAPTER_FILE);
    entryById(outline, 'what-needs').slide = 'What you need (changed)';
    await writeYaml(copy, CHAPTER_FILE, outline);
  }, copy => buildGraph({ sourceDirectory: copy, log, afterBuild: read }));
  expect(changed.counts).toEqual({ 'texts updated': 1 });
  const after = changed.after;
  expect(after.find(block => block.uuid === slide.uuid).title).toBe('What you need (changed)');
  expect(after.length).toBe(before.length);
  expect(new Set(after.map(block => block.uuid)).size).toBe(after.length);
  expect(after.filter(block => /^What you need/.test(block.title)).length).toBe(1);
  const restored = await buildGraph({ log });
  expect(restored.counts).toEqual({ 'texts updated': 1 });
});

test('a changed source updates the graph in place and the original source restores it', async () => {
  // One change of every other kind that a rebuild must handle.
  const changed = await withSourceCopy(async copy => {
    const page = await readYaml(copy, 'tour.yaml');
    const outline = await readYaml(copy, CHAPTER_FILE);
    const slide = entryById(outline, 'what-needs');
    page.set.subtitle = 'A changed subtitle';                                              // value written
    delete page.set.author;                                                                // value removed, on an entry with an id
    const callout = slide.children.find(entry => 'block' in entry);
    delete callout.set;                                                                    // an entry without its values
    slide.children.splice(slide.children.findIndex(entry => 'text' in entry), 1);          // stale block
    slide.children.reverse();                                                              // order
    slide.children.unshift({ block: 'An added block', id: 'check-added', set: { view: 'card' } }); // created, typed, valued
    await writeYaml(copy, 'tour.yaml', page);
    await writeYaml(copy, CHAPTER_FILE, outline);
  }, copy => buildGraph({ sourceDirectory: copy, log }));
  // buildGraph has read the graph back and found it equal to the changed source. The
  // counts show that the build did work of every kind; their size depends on the Slide,
  // because an entry without an id is identified by its position.
  expect(changed.passes).toBeGreaterThan(0);
  expect(changed.counts['blocks created']).toBeGreaterThanOrEqual(1);
  expect(changed.counts['stale blocks removed']).toBeGreaterThanOrEqual(1);
  expect(changed.counts['types assigned']).toBeGreaterThanOrEqual(1);
  expect(changed.counts['parents reordered']).toBeGreaterThanOrEqual(1);
  expect(changed.counts['values written']).toBeGreaterThanOrEqual(1);
  expect(changed.counts['values removed']).toBeGreaterThanOrEqual(1);
  expect(changed.counts['pages created']).toBeUndefined();

  const restored = await buildGraph({ log });
  expect(restored.passes).toBeGreaterThan(0);
  expect(restored.counts['stale blocks removed']).toBeGreaterThanOrEqual(1);
  expect(restored.counts['blocks created']).toBeGreaterThanOrEqual(1);
  const again = await buildGraph({ log });
  expect(again.counts).toEqual({});
});

test('a faulty source stops before Logseq starts and leaves the graph unchanged', async () => {
  const started = Date.now();
  await withSourceCopy(async copy => {
    const outline = await readYaml(copy, CHAPTER_FILE);
    const slide = entryById(outline, 'what-outputs');
    slide.set = { ...slide.set, slide_layuot: 'columns' };
    delete slide.set.slide_layout;
    await writeYaml(copy, CHAPTER_FILE, outline);
  }, async copy => {
    await expect(buildGraph({ sourceDirectory: copy, log }))
      .rejects.toThrow(/tour\/01-what-it-is\.yaml: Slide "One outline, two outputs".*slide_layuot: Unknown field "slide_layuot"\. Did you mean slide_layout\?/s);
  });
  // Starting the isolated Logseq alone takes longer than this.
  expect(Date.now() - started).toBeLessThan(5000);
  const report = await buildGraph({ log });
  expect(report.counts).toEqual({});
});

test('check and generate report no problem and write every enabled output', async () => {
  await fs.rm(output, { recursive: true, force: true });
  const report = await generateDemo({ output, log });
  const result = report.after;
  // generateDemo throws on any warning or error of check --strict and generate.
  for (const notice of result.adaptations) expect(notice.severity).toBe('info');
  expect(result.generate.status).toBe('ok');
  generated = result.generate.result.publications;
  expect(result.generate.result.publications.map(publication => publication.title).sort()).toEqual(report.publications.map(publication => publication.title).sort());
  const source = await loadSource();
  for (const publication of result.generate.result.publications) {
    expect(publication.status).toBe('committed');
    const outputs = source.entries.find(entry => entry.type === 'publication' && (entry.title || entry.text) === publication.title).set.outputs ?? ['presentation', 'document'];
    if (outputs.includes('presentation')) {
      const html = await fs.readFile(path.join(publication.directory, 'presentation/index.html'), 'utf8');
      expect(html).toContain('data-lecturer-deck');
    } else await expect(fs.access(path.join(publication.directory, 'presentation'))).rejects.toThrow();
    if (outputs.includes('document')) {
      const files = await fs.readdir(path.join(publication.directory, 'document'));
      const pdf = files.find(file => file.endsWith('.pdf'));
      expect(pdf, `${publication.title} has a PDF`).toBeTruthy();
      expect((await fs.stat(path.join(publication.directory, 'document', pdf))).size).toBeGreaterThan(10_000);
    } else await expect(fs.access(path.join(publication.directory, 'document'))).rejects.toThrow();
  }
});

test('every Slide is shown at full size, except the one that demonstrates content fitting', async () => {
  const source = await loadSource();
  const fitted = new Set(source.entries.filter(entry => entry.demonstrates.includes('content-fitting')).map(entry => entry.title));
  expect(fitted.size, 'the tour demonstrates content fitting').toBeGreaterThan(0);
  const publications = source.entries.filter(entry => entry.type === 'publication' && (entry.set.outputs ?? ['presentation']).includes('presentation'));
  expect(publications.length).toBeGreaterThan(1);
  const reduced = [], demonstrated = [];
  for (const publication of publications) {
    const directory = path.join(generated.find(item => item.title === publication.title).directory, 'presentation');
    await withDeck(directory, async ({ page, problems }) => {
      const records = await visitSlides(page);
      expect(records.length, `${publication.title} has Slides`).toBeGreaterThan(3);
      for (const record of records) {
        if (fitted.has(record.title)) demonstrated.push(record);
        else if (record.scale < 1) reduced.push(`${publication.title}: "${record.title}" is reduced to ${Math.round(record.scale * 100)} %`);
      }
      // A Presentation that a file server delivers has no preview session and no site icon.
      expect(problems.filter(problem => !/api\/session\/|favicon\.ico|status of 404/.test(problem)), publication.title).toEqual([]);
    });
  }
  expect(reduced).toEqual([]);
  // The demonstration is real: its content is reduced, and stays readable.
  expect(demonstrated.length).toBe(fitted.size);
  for (const record of demonstrated) {
    expect(record.scale).toBeLessThan(1);
    expect(record.scale).toBeGreaterThan(0.6);
  }
});

test('the short tour carries the first 100 rolls through the lesson', async () => {
  const short = generated.find(item => item.title === 'Logseq Lecturer in 18 slides');
  const document = await fs.readFile(path.join(short.directory, 'document/main.typ'), 'utf8');
  for (const number of [3, 4, 5, 6]) expect(document).toContain(`Figure ${number}: `);
  expect(document).toContain('How the highlights work.');
  for (const url of ['https://revealjs.com/', 'https://typst.app/']) expect(document).toContain(url);
  await withDeck(path.join(short.directory, 'presentation'), async ({ page }) => {
    expect(await page.evaluate(() => window.LecturerDeck.getSlides().length)).toBe(18);
    const show = number => page.evaluate(n => { window.LecturerDeck.slide(n - 1); }, number);
    const current = page.locator('section.present');
    await show(3);
    await current.getByRole('button', { name: 'Roll 100', exact: true }).click();
    await show(4);
    await expect(current.locator('.ld-histogram')).toHaveAttribute('data-samples', '100');
    await expect(current.getByLabel('Expected', {exact:true})).not.toBeChecked();
    await current.getByLabel('Expected', {exact:true}).check();
    await current.getByLabel('95% range').check();
    await expect(current.locator('.ld-interpretation')).toContainText('10–24');
    await current.getByRole('slider').press('Home');
    await expect(current.locator('.ld-position')).toHaveText('1 / 100 rolls');
    await expect(current.locator('.ld-expected')).toHaveCount(11);
    await show(6);
    await expect(current.locator('.ld-summary')).toHaveAttribute('data-samples', '100');
    await expect(current.locator('.ld-summary')).toHaveAttribute('data-expected-mean', '7');
    await expect(page.locator('section[data-transition="slide"]')).toHaveCount(18);
    await show(8);
    const outline = current.locator('.pub-sequence-current img');
    await expect(outline).toHaveAttribute('alt', /native tags/);
    // Compare relative to the overlay while the entire Slide may still be moving.
    const position = () => outline.evaluate(image => {
      const frame = image.closest('.pub-overlay').getBoundingClientRect();
      const bounds = image.getBoundingClientRect();
      return [Math.round(bounds.left + bounds.width / 2 - frame.left), Math.round(bounds.top - frame.top)];
    });
    const first = await position();
    await page.evaluate(() => window.LecturerDeck.nextFragment());
    await expect(outline).toHaveAttribute('alt', /compact controls/);
    expect(await position()).toEqual(first);
    await page.evaluate(() => window.LecturerDeck.nextFragment());
    await expect(outline).toHaveAttribute('alt', /Slide ribbon/);
    expect(await position()).toEqual(first);
    await page.evaluate(() => window.LecturerDeck.prevFragment());
    await expect(outline).toHaveAttribute('alt', /compact controls/);
    await page.evaluate(() => window.LecturerDeck.prevFragment());
    await expect(outline).toHaveAttribute('alt', /native tags/);
    expect(await position()).toEqual(first);
    await show(10);
    await expect(current).toContainText('Custom templates are optional.');
    await expect(current).toContainText('HTML for slides and Typst for handouts');
    await show(12);
    await expect(current.locator('pre.pub-code code.hljs')).toHaveCount(2);
    // Reveal keeps a copy per step. Only one may be visible, at a stable position.
    const listing = current.locator('pre.pub-code code.hljs:visible');
    await expect(listing).toHaveAttribute('data-line-numbers', '3-4');
    const origin = () => listing.evaluate(code => [code.offsetLeft, code.offsetTop]);
    const start = await origin();
    for (const [action, lines] of [['nextFragment', '6-7'], ['prevFragment', '3-4']]) {
      await page.evaluate(method => window.LecturerDeck[method](), action);
      await expect(listing).toHaveCount(1);
      await expect(listing).toHaveAttribute('data-line-numbers', lines);
      expect(await origin()).toEqual(start);
    }
    await show(13);
    await expect(current.locator('img')).toHaveCount(2);
    expect(await current.locator('img').evaluateAll(images => images.every(img => img.naturalWidth > 0))).toBe(true);
    await show(17);
    const sources = current.locator('.pub-sources');
    await expect(sources.locator('li')).toHaveCount(3);
    for (const url of ['https://revealjs.com/', 'https://typst.app/', 'https://logseq-lecturer.pages.dev/examples/dice/'])
      await expect(sources.locator(`a[href="${url}"]`)).toHaveCount(1);
    for (const number of [8, 9, 10, 13, 14, 17]) {
      await show(number);
      await expect(current.locator('figcaption')).toHaveCount(number === 8 ? 3 : 0);
      const screenshots = current.locator('img.pub-media');
      await expect(screenshots).toHaveCount(number === 8 ? 3 : [9, 13].includes(number) ? 2 : 1);
      expect(await screenshots.evaluateAll(images => images.every(img => getComputedStyle(img).borderTopStyle === 'solid'))).toBe(true);
    }
  });
});

// place-logos-in-template-slots: the real chain from a Logo block in Logseq to both outputs.
// The Demo graph itself has no logo; the last build restores it.
test('a Logo block of the Design profile reaches both outputs, and a new image starts a new generation', async () => {
  const directory = path.join(repositoryRoot, 'output/demo-check-logo');
  await fs.rm(directory, { recursive: true, force: true });
  const generateWith = image => withSourceCopy(async copy => {
    const profiles = await readYaml(copy, 'profile.yaml');
    entryById(profiles, 'profile-demo').children = [{ text: 'Used in the winter term' }, { logo: null, image, id: 'check-logo' }];
    await writeYaml(copy, 'profile.yaml', profiles);
  }, copy => generateDemo({ sourceDirectory: copy, output: directory, log }));
  const sources = report => {
    const publication = report.after.generate.result.publications.find(item => item.title === 'Logseq Lecturer tour');
    return fs.readFile(path.join(publication.directory, 'presentation/index.html'), 'utf8').then(html => ({
      publication, title: html.match(/class="pub-theme-logo" src="([^"]+)"/)?.[1], corner: [...new Set([...html.matchAll(/class="suite-logo" src="([^"]+)"/g)].map(m => m[1]))], notes: html.includes('winter term') }));
  };
  try {
    const first = await sources(await generateWith('images/mark.png'));
    expect(first.title).toMatch(/^assets\/.+\.png$/);
    expect(first.corner).toEqual([first.title]);
    expect(first.notes).toBe(false);
    const file = path.join(first.publication.directory, 'presentation', first.title);
    expect(await fs.readFile(file)).toEqual(await fs.readFile(path.join(defaultSourceDirectory, 'assets/images/mark.png')));
    const second = await sources(await generateWith('images/lectern.png'));
    expect(second.title).not.toBe(first.title);
    expect(second.corner).toEqual([second.title]);
    expect(second.publication.status).toBe('committed');
  } finally { await buildGraph({ log }); await fs.rm(directory, { recursive: true, force: true }); }
});
