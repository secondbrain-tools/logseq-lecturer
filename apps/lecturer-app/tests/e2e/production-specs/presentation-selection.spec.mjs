import { test, expect } from '@playwright/test';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { call, initializeGraph } from '../host.mjs';
import { ensureTags, readSchema } from '../native-schema.mjs';
import { startNativeHttp } from '../probe.mjs';
import { root, withHost } from '../runtime.mjs';
import { uuidOf } from '../seed.mjs';

const exec = promisify(execFile);
const desktopExport = `
import json, sys
from http.cookiejar import CookieJar
from pathlib import Path
from urllib.request import build_opener, HTTPCookieProcessor
from uuid import uuid4
from app.artifacts.publisher import GenerationPublisher, sha
from app.config import YamlConfig
from app.state import AppState
from app.ui.ui_calls import UiCalls
from app.logseq.native import PublicationIdentity
from app.presentation.native_preview import NativePreviewService

settings = json.load(sys.stdin)
output = Path(settings['output'])
config = YamlConfig(Path(settings['config']))
config.config['logseq'] = settings['api']
identity = PublicationIdentity(settings['graph'], settings['publication'])
state = AppState(selected_presentations=[identity.key], export_directory=str(output))
ui = UiCalls(config, state)
assert ui.is_connected(), ui.get_last_connection_error()
artifact_root = config.get_artifact_root(str(output))
legacy = GenerationPublisher(artifact_root, session_validator=lambda *_: True)
fingerprint = sha(b'legacy')
job = legacy.begin(
    identity, session_epoch=ui.gateway.session.epoch, snapshot_id=str(uuid4()),
    snapshot_fingerprint=fingerprint, config_fingerprint=fingerprint,
    enabled=('presentation',), requested=('presentation',),
)
with legacy.stage(job) as stage:
    html = stage.write('presentation/index.html', b'<html>Earlier generation</html>')
    target = stage.built_target('presentation', 'presentation/index.html', [html],
                                [{'kind': 'node', 'identity': identity.key, 'sha256': fingerprint}], fingerprint)
    old = stage.commit(stage.manifest(
        display_title='Earlier generation',
        desired_fingerprints={'presentation': fingerprint, 'document': fingerprint},
        targets={'presentation': target, 'document': {'status': 'disabled', 'provenance': 'none'}},
    ))
result, = ui.generate(lambda *_: None)
reopened = UiCalls(config, state).processor()
preview = NativePreviewService(reopened.publisher, sessions=reopened.sessions).start()
try:
    http = build_opener(HTTPCookieProcessor(CookieJar()))
    with http.open(preview.open_publication(identity), timeout=10) as response:
        assert b'<iframe' in response.read()
    with http.open(preview.open_pinned(identity, old.manifest['generationId']), timeout=10) as response:
        body = response.read().decode()
    context = json.JSONDecoder().raw_decode(body.split('const context=', 1)[1])[0]
    with http.open(preview.url + context['initial']['url'], timeout=10) as response:
        assert b'Earlier generation' in response.read()
finally:
    preview.close()
assert result.build.generation_id is None
assert len(list(artifact_root.rglob('manifest.json'))) >= 1
with_history = config.config.setdefault('export', {})
with_history['keep-generations'] = True
history, = ui.generate(lambda *_: None)
assert history.build.generation_id
with_history['keep-generations'] = False
direct, = ui.generate(lambda *_: None)
assert direct.build.generation_id is None
assert direct.build.directory == history.build.directory == result.build.directory
assert reopened.publisher.generation(identity, history.build.generation_id)
print(json.dumps({'build': str(result.build.directory), 'generation': str(history.generation.directory)}))
`;
const probe = `
import json, sys
from app.logseq.gateway import Endpoint, NativeGateway
from app.logseq.repository import NativeRepository
from app.logseq.selection import NativeSelection

fixture = json.load(sys.stdin)
gateway = NativeGateway(Endpoint(fixture['api']['url'], fixture['api']['token']))
session = gateway.connect()
assert session.graph_uuid == fixture['graph']
selection = NativeSelection(NativeRepository(gateway)).refresh(include_page_ancestry=True)
eligible = set(selection.publications('presentation'))
result = {}
for name, uuid in fixture['publications'].items():
    key = f'{session.graph_uuid}/{uuid}'
    assert key in eligible
    option = selection.option(key)
    result[name] = {'key': key, 'path': option.page_ancestry, 'diagnostic': option.hierarchy_error}
print(json.dumps(result))
`;

test('Lecturer discovers Logseq page hierarchy and moves over native HTTP', async () => {
  await withHost(async context => {
    const ready = await initializeGraph(context);
    const { frame } = ready;
    const { publication, slide } = await ensureTags(frame, await readSchema());
    const suffix = randomUUID().slice(0, 8);
    const prefix = 'Lecturer hierarchy ' + suffix;
    const labTitle = 'Lab ' + suffix;
    const secondLabTitle = 'Lab 2 ' + suffix;
    async function page(title) {
      const created = await call(frame, 'Editor', 'createPage', title, {}, {
        createFirstBlock: false, redirect: false,
      });
      const uuid = uuidOf(created);
      expect(uuid).toBeTruthy();
      return uuid;
    }
    const courses = await page(prefix);
    const lab = await page(prefix + '/' + labTitle);
    const intro = await page(prefix + '/' + labTitle + '/Intro ' + suffix);
    const secondLab = await page(prefix + '/' + secondLabTitle);
    const welcome = await page(prefix + ' Welcome');
    const quiz = uuidOf(await call(frame, 'Editor', 'insertBlock', lab, 'Quiz', { sibling: false }));
    const publications = { intro, quiz, welcome };
    for (const uuid of Object.values(publications))
      await call(frame, 'Editor', 'addBlockTag', uuid, uuidOf(publication));

    expect((await startNativeHttp(context)).connected).toBe(true);
    async function discover() {
      const installed = process.env.LECTURER_ACCEPTANCE_INSTALLED === '1';
      const python = process.env.LECTURER_ACCEPTANCE_PYTHON || path.join(root, '.venv/bin/python');
      const args = installed ? ['-I', '-c', probe] : ['-c', probe];
      const job = exec(python, args, { cwd: root, timeout: 30_000 });
      job.child.stdin.end(JSON.stringify({ api: context.config.api, graph: ready.nativeGraphUuid, publications }));
      return JSON.parse((await job).stdout);
    }
    const before = await discover();
    const coursePath = [courses, prefix];
    const labPath = [lab, labTitle];
    expect(before.intro.path).toEqual([coursePath, labPath]);
    expect(before.quiz.path).toEqual([coursePath, labPath]);
    expect(before.welcome.path).toEqual([]);
    expect(Object.values(before).map(entry => entry.diagnostic)).toEqual([null, null, null]);

    await call(frame, 'Editor', 'moveBlock', intro, secondLab, { children: true });
    await expect.poll(async () => (await discover()).intro.path).toEqual([coursePath, [secondLab, secondLabTitle]]);
    const after = await discover();
    expect(after.intro.key).toBe(before.intro.key);
    expect(after.quiz).toEqual(before.quiz);

    if (process.env.LECTURER_ACCEPTANCE_INSTALLED === '1') {
      const step = uuidOf(await call(frame, 'Editor', 'insertBlock', quiz, 'Readable output test slide', { sibling: false }));
      await call(frame, 'Editor', 'addBlockTag', step, uuidOf(slide));
      await call(frame, 'Editor', 'insertBlock', step, 'Exported by the installed Lecturer.', { sibling: false });
      const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'lecturer-readable-acceptance-'));
      const python = process.env.LECTURER_ACCEPTANCE_PYTHON;
      try {
        const config = path.join(temp, 'config.json');
        await fs.writeFile(config, JSON.stringify({
          'output-layout': { 'include-graph-name': false, 'hierarchy-depth': 2 },
        }));
        const expected = path.join('lecturer-hierarchy-' + suffix, 'lab-' + suffix, 'quiz');
        const outputSnapshot = async directory => {
          const output = new Map();
          for (const tree of [path.join(directory, 'builds', expected),
                              path.join(directory, 'artifacts', expected, 'generations')]) {
            const files = await fs.readdir(tree, { recursive: true, withFileTypes: true })
              .catch(error => { if (error.code === 'ENOENT') return []; throw error; });
            for (const file of files) {
              if (!file.isFile()) continue;
              const filename = path.join(file.parentPath, file.name);
              const stat = await fs.stat(filename, {bigint: true});
              output.set(filename, { signature: `${stat.ino}:${stat.mtimeNs}`, bytes: Number(stat.size) });
            }
          }
          return output;
        };
        const runExport = async (directory, configPath) => {
          const artifacts = path.join(directory, 'artifacts');
          const previous = await outputSnapshot(directory);
          const start = performance.now();
          // generate replaces the retired export; changed-only is its default (add-command-line-automation).
          const { stdout } = await exec(python, ['-I', '-m', 'app', '--config', configPath,
            '--endpoint', context.config.api.url, '--token-env', 'LECTURER_CLI_TEST_TOKEN',
            'generate', `${ready.nativeGraphUuid}/${quiz}`, '--artifact-root', artifacts,
            '--output-dir', directory, '--format', 'json'], {
            cwd: temp, timeout: 120_000, env: { ...process.env, LECTURER_CLI_TEST_TOKEN: context.config.api.token },
          });
          const elapsedMs = Math.round(performance.now()-start);
          const current = await outputSnapshot(directory);
          const publishedBytes = [...current].reduce((total, [filename, file]) =>
            total + (previous.get(filename)?.signature === file.signature ? 0 : file.bytes), 0);
          return { ...JSON.parse(stdout).result.publications[0], elapsedMs, publishedBytes };
        };
        const historical = path.join(temp, 'history.json');
        await fs.writeFile(historical, JSON.stringify({
          ...JSON.parse(await fs.readFile(config, 'utf8')), export: { 'keep-generations': true },
        }));
        const cliOutput = path.join(temp, 'cli');
        const historyOutput = path.join(temp, 'cli-history');
        const built = await runExport(cliOutput, config);
        const archived = await runExport(historyOutput, historical);
        expect(built.build.directory).toBe(path.join(cliOutput, 'builds', expected));
        expect(built.directory).toBe(built.build.directory);
        expect(built.outputMode).toBe('direct');
        expect(built.generationId).toBeNull();
        expect((await fs.readdir(path.join(cliOutput, 'artifacts', expected))).includes('generations')).toBe(false);
        expect(archived.directory).toBe(path.join(historyOutput, 'artifacts', expected, 'generations', 'generation-1'));
        expect(archived.outputMode).toBe('history');
        expect(archived.generationId).toBeTruthy();
        expect((await fs.readFile(built.build.entrypoints.document)).subarray(0, 5).toString()).toBe('%PDF-');
        expect((await fs.readFile(archived.build.entrypoints.document)).subarray(0, 5).toString()).toBe('%PDF-');
        const unchanged = await runExport(cliOutput, config);
        const unchangedHistory = await runExport(historyOutput, historical);
        expect(unchanged.revision).toBe(built.revision);
        expect(unchangedHistory.generationId).toBe(archived.generationId);
        await call(frame, 'Editor', 'updateBlock', step, 'Readable output test slide updated');
        const edited = await runExport(cliOutput, config);
        const editedHistory = await runExport(historyOutput, historical);
        expect(edited.revision).not.toBe(built.revision);
        expect(editedHistory.generationId).not.toBe(archived.generationId);
        const bytes = async directory => {
          const files = await fs.readdir(directory, { recursive: true, withFileTypes: true });
          const sizes = await Promise.all(files.filter(item => item.isFile()).map(item =>
            fs.stat(path.join(item.parentPath, item.name)).then(info => info.size)));
          return sizes.reduce((total, size) => total + size, 0);
        };
        console.log('Installed export comparison', JSON.stringify({
          directMs: [built.elapsedMs, unchanged.elapsedMs, edited.elapsedMs],
          historyMs: [archived.elapsedMs, unchangedHistory.elapsedMs, editedHistory.elapsedMs],
          directPublishedBytes: [built.publishedBytes, unchanged.publishedBytes, edited.publishedBytes],
          historyPublishedBytes: [archived.publishedBytes, unchangedHistory.publishedBytes, editedHistory.publishedBytes],
          currentBuildBytes: await bytes(built.directory),
          retainedGenerationBytes: await bytes(path.join(historyOutput, 'artifacts', expected, 'generations')),
        }));
        const desktop = path.join(temp, 'desktop');
        const job = exec(python, ['-I', '-c', desktopExport], { cwd:temp, timeout:120_000 });
        job.child.stdin.end(JSON.stringify({
          api: context.config.api, graph: ready.nativeGraphUuid, publication: quiz, output: desktop, config,
        }));
        const result = JSON.parse((await job).stdout);
        expect(result.build).toBe(path.join(desktop, 'builds', expected));
        expect(result.generation).toBe(path.join(desktop, 'artifacts', expected, 'generations', 'generation-1'));
      } finally {
        await exec(python, ['-I', '-c', 'from app.artifacts.publisher import writable_tree_remove; from pathlib import Path; import sys; writable_tree_remove(Path(sys.argv[1]))', temp]);
      }
    }
  }, { name: 'presentation-parent-pages', server: true });
});
