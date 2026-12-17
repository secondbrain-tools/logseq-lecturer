// The parts of the demo generation that need neither Logseq nor the app:
// the check for external programs and the sorting of reported problems.
import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyProblems, preflight } from '../generate.mjs';

const node = (uuid, parent, extra = {}) => ({ uuid, parent, isPage: false, label: `Block ${uuid}`, text: uuid, ...extra });
const withVideo = {
  nodes: [
    { uuid: 'tour', parent: null, isPage: true, type: 'publication', text: 'Tour', label: 'Page "Tour"' },
    node('title', 'tour', { type: 'slide', text: 'Welcome' }),
    node('title-background', 'title', { type: 'slide-background', asset: 'video/intro.webm' }),
    node('media', 'tour', { type: 'chapter', text: 'Media' }),
    node('media-slide', 'media', { type: 'slide', text: 'Video' }),
    node('media-group', 'media-slide', { type: 'group', text: 'Left' }),
    node('media-video', 'media-group', { asset: 'video/wave.mp4' }),
    node('media-picture', 'media-slide', { asset: 'images/dot.png' }),
  ],
};
const emptyPath = { PATH: '/nonexistent-directory-for-the-demo-test' };

test('a missing FFmpeg is named with the Chapter and the Slide that hold video', async () => {
  const missing = await preflight(withVideo, { environment: emptyPath });
  const sentence = missing.find(line => line.includes('FFmpeg'));
  assert.ok(sentence, missing.join('\n'));
  assert.match(sentence, /Chapter "Media"/);
  assert.match(sentence, /Slide "Welcome"/);
  assert.doesNotMatch(sentence, /Slide "Video"/, 'a video inside a Chapter is named by its Chapter');
});

test('a source without video does not ask for FFmpeg', async () => {
  const pictures = { nodes: withVideo.nodes.filter(entry => !/\.(mp4|webm)$/.test(entry.asset ?? '')) };
  assert.deepEqual((await preflight(pictures, { environment: emptyPath })).filter(line => line.includes('FFmpeg')), []);
});

test('a Draw.io diagram asks for the executable unless the environment names an existing file', async () => {
  const diagram = { nodes: [...withVideo.nodes.slice(0, 1), node('c', 'tour', { type: 'chapter', text: 'Diagrams' }), node('d', 'c', { asset: 'diagrams/flow.drawio' })] };
  const missing = await preflight(diagram, { environment: emptyPath });
  assert.match(missing.find(line => line.includes('Draw.io')) ?? '', /Chapter "Diagrams".*LECTURER_DEMO_DRAWIO/);
  const present = await preflight(diagram, { environment: { ...emptyPath, LECTURER_DEMO_DRAWIO: process.execPath } });
  assert.deepEqual(present.filter(line => line.includes('Draw.io')), []);
});

const result = (diagnostics, problems) => ({ result: { publications: [{ title: 'Tour', diagnostics: { diagnostics }, problems }] } });
const warning = (code, extra = {}) => ({ severity: 'warning', code, target: 'document', message: '', ...extra });

test('every warning and every listed problem is unexpected', () => {
  const sorted = classifyProblems(result([warning('ARTIFACT_TARGET_INAPPLICABLE', { message: 'laserpointer' })], [{ summary: 'The artifact "laserpointer" does not apply to this output.' }]));
  assert.equal(sorted.unexpected.length, 1);
  assert.match(sorted.unexpected[0].summary, /laserpointer/);
  // A warning the app did not list is reported with its technical notice.
  const unlisted = classifyProblems(result([warning('DOCUMENT_LAYOUT_LINEARIZED', { message: 'x' })], []));
  assert.equal(unlisted.unexpected.length, 1);
  assert.match(unlisted.unexpected[0].technical.message, /document x/);
});

test('a failed command is unexpected', () => {
  assert.equal(classifyProblems({ error: { code: 'SETTINGS_INVALID' } }).unexpected.length, 1);
});

test('information about the PDF form of a Presentation feature is counted, not a problem', () => {
  const adaptation = { severity: 'info', code: 'DOCUMENT_VIDEO_STATIC', target: 'document' };
  const sorted = classifyProblems(result([adaptation, { severity: 'info', code: 'TEMPLATE_SELECTED', target: 'document' }], []));
  assert.deepEqual([sorted.adaptations.length, sorted.unexpected.length], [1, 0]);
  assert.equal(sorted.adaptations[0].publication, 'Tour');
  // The same code as a warning stays a problem.
  const strict = classifyProblems(result([{ ...adaptation, severity: 'warning' }], [{ summary: 'a' }]));
  assert.deepEqual([strict.adaptations.length, strict.unexpected.length], [0, 1]);
});
