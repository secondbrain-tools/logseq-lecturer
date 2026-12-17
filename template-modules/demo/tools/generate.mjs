#!/usr/bin/env node
// Generate the demonstration Lectures with the real command line of the
// Lecturer app against the Demo graph in the isolated Logseq. The graph is first
// brought in line with its source, so the output always belongs to the source.
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { repositoryRoot } from './source.mjs';
import { buildGraph } from './build-graph.mjs';
import { startHttpApi } from './host.mjs';

const run = promisify(execFile);
const appRoot = path.join(repositoryRoot, 'apps/lecturer-app');
export const outputDirectory = path.join(repositoryRoot, 'output/demo');
const TOKEN_VARIABLE = 'LECTURER_DEMO_TOKEN';

/**
 * Information with which the app says that the PDF shows a feature of the
 * Presentation in another form: a video as one frame, a reveal step in full, a
 * table view without its surface (spec generation-notices). They are counted
 * and reported, never a problem.
 */
const isAdaptation = notice => notice.severity === 'info' && notice.target === 'document' && /^DOCUMENT_[A-Z_]+$/.test(notice.code ?? '');

/**
 * Sorts the notices of a `check` or `generate` result: `adaptations` are the
 * information about the PDF form of a Presentation feature, `unexpected` every
 * warning, error and listed problem.
 */
export function classifyProblems(result) {
  const adaptations = [], unexpected = [];
  for (const publication of result?.result?.publications ?? []) {
    const diagnostics = publication.diagnostics?.diagnostics ?? [];
    for (const notice of diagnostics.filter(isAdaptation)) adaptations.push({ publication: publication.title, ...notice });
    for (const problem of publication.problems ?? []) unexpected.push({ publication: publication.title, ...problem });
    // A warning or error that the app did not list as a problem is still reported, with its technical notice.
    const listed = (publication.problems ?? []).length;
    const notices = diagnostics.filter(diagnostic => ['warning', 'error'].includes(diagnostic.severity));
    if (notices.length !== listed)
      for (const notice of notices)
        unexpected.push({ publication: publication.title, summary: 'Reported:', technical: { code: notice.code, message: `${notice.target ?? ''} ${notice.message ?? ''} ${notice.source_uuid ?? ''}`.trim() } });
  }
  if (result?.error) unexpected.push(result.error);
  return { adaptations, unexpected };
}

const DRAWIO_VARIABLE = 'LECTURER_DEMO_DRAWIO';
const DRAWIO_VERSION = '32.6.1';

/** Titles of the Chapters (or, outside a Chapter, the Slides) that hold an asset matching `pattern`. */
function placesOf(expected, pattern) {
  const byUuid = new Map(expected.nodes.map(node => [node.uuid, node]));
  const places = new Set();
  for (const node of expected.nodes) {
    const file = node.media ?? node.asset;
    if (!file || !pattern.test(file)) continue;
    let place = null;
    for (let ancestor = byUuid.get(node.parent); ancestor; ancestor = byUuid.get(ancestor.parent)) {
      if (ancestor.type === 'slide' && !place) place = `Slide "${ancestor.text}"`;
      if (ancestor.type === 'chapter') { place = `Chapter "${ancestor.text}"`; break; }
    }
    places.add(place ?? `"${node.label}"`);
  }
  return [...places];
}

/**
 * Programs that generation needs for the content of the Demo graph. Returns
 * one sentence per missing program; it reads the source only, so it runs
 * before Logseq is contacted.
 */
export async function preflight(expected, { environment = process.env } = {}) {
  const missing = [];
  const video = placesOf(expected, /\.(mp4|webm|mov)$/i);
  if (video.length) {
    try { await run('ffmpeg', ['-version'], { env: environment }); }
    catch { missing.push(`FFmpeg (the command "ffmpeg") is not on the search path. ${video.join(' and ')} of the Demo graph ${video.length === 1 ? 'holds' : 'hold'} video; install FFmpeg and run the command again.`); }
  }
  const drawio = placesOf(expected, /\.drawio$/i);
  if (drawio.length) {
    try { await fs.access(environment[DRAWIO_VARIABLE] ?? ''); }
    catch { missing.push(`The Draw.io executable is not known. ${drawio.join(' and ')} of the Demo graph ${drawio.length === 1 ? 'holds' : 'hold'} a Draw.io diagram; set ${DRAWIO_VARIABLE} to the executable of Draw.io ${DRAWIO_VERSION} and run the command again.`); }
  }
  try { await fs.access(path.join(appRoot, '.venv/bin/python')); }
  catch { missing.push('The Python environment of the app is missing; run "npm run setup".'); }
  return missing;
}

/** Runs the app's command line and returns `{code, stdout, stderr}` without throwing on a failing command. */
export async function commandLine(api, args, { settings } = {}) {
  const python = path.join(appRoot, '.venv/bin/python');
  const base = ['-I', '-m', 'app', '--endpoint', api.url, '--token-env', TOKEN_VARIABLE, ...(settings ? ['--config', settings] : [])];
  try {
    const { stdout, stderr } = await run(python, [...base, ...args], {
      cwd: appRoot, env: { ...process.env, PYTHONPATH: '', PYTHONSAFEPATH: '1', [TOKEN_VARIABLE]: api.token },
      timeout: 900_000, maxBuffer: 32 * 1024 * 1024,
    });
    return { code: 0, stdout, stderr };
  } catch (error) {
    if (typeof error.code !== 'number') throw error;
    return { code: error.code, stdout: error.stdout ?? '', stderr: error.stderr ?? '' };
  }
}

/**
 * Parses a command's JSON result and throws unless it reports no warning and no
 * error. Logs the number of adaptations per code.
 */
function requireClean(name, outcome, log) {
  let result;
  try { result = JSON.parse(outcome.stdout); }
  catch { throw Object.assign(new Error(`"${name}" gave no JSON result (exit code ${outcome.code}):\n${outcome.stdout}\n${outcome.stderr.slice(-2000)}`), { result: outcome }); }
  const { adaptations, unexpected } = classifyProblems(result);
  if (unexpected.length || outcome.code !== 0) {
    const lines = unexpected.map(problem => `${problem.publication ?? ''}: ${problem.summary ?? problem.message ?? ''} ${problem.location ?? ''} [${problem.technical?.code ?? problem.code ?? ''}] ${problem.technical?.message ?? ''}`.trim());
    throw Object.assign(new Error(`"${name}" reported problems (exit code ${outcome.code}):\n${lines.join('\n') || outcome.stderr.slice(-2000)}`), { result: outcome, parsed: result });
  }
  if (adaptations.length) {
    const counts = new Map();
    for (const notice of adaptations) counts.set(notice.code, (counts.get(notice.code) ?? 0) + 1);
    log(`"${name}": ${adaptations.length} notices that the PDF shows a feature of the Presentation in another form (${[...counts].map(([code, count]) => `${count} ${code}`).join(', ')}).`);
  }
  return { result, adaptations };
}

/**
 * Checks and generates every Lecture of the open Demo graph into `output`
 * and returns `{check, generate, adaptations, output, reportFile}`.
 * `host` is the open Demo graph with its HTTP API started, `report` the result
 * of the build and `expected` the expected graph. Throws when the check or the
 * generation reports a problem.
 */
export async function generateInto(host, report, { expected }, { output = outputDirectory, log = () => {}, inspect } = {}) {
  await fs.mkdir(output, { recursive: true });
  const settings = path.join(output, 'settings.yaml');
  // The demo has settings of its own, so the settings of the desktop app neither change nor leak into it.
  const drawio = expected.nodes.some(node => /\.drawio$/i.test(node.media ?? ''))
    ? ['tools:', '  drawio:', `    executable: ${JSON.stringify(process.env[DRAWIO_VARIABLE])}`, `    version: ${JSON.stringify(DRAWIO_VERSION)}`] : [];
  await fs.writeFile(settings, [
    '# Settings of the demo generation; written by demo/tools/generate.mjs on every run.',
    `output-dir: ${JSON.stringify(output)}`,
    'logseq:', `  url: ${JSON.stringify(host.api.url)}`, '  token: ""',
    'output-layout:', '  include-graph-name: false', ...drawio, '',
  ].join('\n'));
  const references = report.publications.map(publication => `${report.graphUuid}/${publication.uuid}`);
  log(`Checking ${references.length} Lecture${references.length === 1 ? '' : 's'}.`);
  const check = await commandLine(host.api, ['check', '--strict', '--format', 'json', ...references], { settings });
  const checked = requireClean('check --strict', check, log);
  log('Generating.');
  const reportFile = path.join(output, 'report.json');
  const generate = await commandLine(host.api, ['generate', ...references, '--output-dir', output, '--artifact-root', path.join(output, 'artifacts'),
    '--report', reportFile, '--format', 'json'], { settings });
  const generated = requireClean('generate', generate, log);
  const result = { check: checked.result, generate: generated.result, adaptations: generated.adaptations, output, reportFile };
  if (inspect) result.inspection = await inspect(host, result, report);
  return result;
}

/**
 * Builds the Demo graph, then checks and generates every Lecture of it.
 * Returns the report of the build with `after` set to the result of
 * generateInto. Throws before Logseq starts when a tool that the source needs
 * is missing.
 */
export async function generateDemo({ sourceDirectory, output = outputDirectory, log = () => {}, inspect } = {}) {
  return buildGraph({
    sourceDirectory, log,
    beforeHost: async ({ expected }) => {
      const missing = await preflight(expected);
      if (missing.length) throw Object.assign(new Error(`Generation cannot start:\n${missing.join('\n')}`), { missing });
    },
    afterBuild: async (host, report, context) => {
      await startHttpApi(host);
      return generateInto(host, report, context, { output, log, inspect });
    },
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const report = await generateDemo({ log: line => console.error(line) });
    console.log(`Generated ${report.publications.map(publication => `"${publication.title}"`).join(', ')} into ${path.relative(process.cwd(), report.after.output) || '.'}.`);
    for (const publication of report.after.generate.result.publications)
      console.log(`  ${publication.title}: ${path.relative(process.cwd(), publication.directory)}`);
    console.log(`The full report is ${path.relative(process.cwd(), report.after.reportFile)}.`);
  } catch (error) {
    console.error(error.result || error.problems || error.missing ? error.message : error.stack ?? error.message);
    process.exit(1);
  }
}
