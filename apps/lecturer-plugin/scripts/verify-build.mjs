/** Refuse a stale release, including source-only patches that were not rebuilt. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const sha = value => createHash('sha256').update(value).digest('hex');
export async function verifyBuild(root) {
  const pkg = JSON.parse(await fs.readFile(path.join(root,'package.json'),'utf8'));
  const build = JSON.parse(await fs.readFile(path.join(root,'dist/BUILD.json'),'utf8'));
  const problems = [];
  if (build.version !== pkg.version || build.entry !== pkg.main) problems.push('Package version/entry and compiled build differ.');
  const actual = await fs.readFile(path.join(root,pkg.main));
  if (sha(actual) !== build.sha256) problems.push(`Compiled entry changed: ${pkg.main}`);
  for (const [file,digest] of Object.entries(build.sources ?? {})) {
    const source = path.resolve(root,file);
    if (!source.startsWith(path.resolve(root)+path.sep)) throw new Error('Unsafe path in BUILD.json.');
    try { if (sha(await fs.readFile(source)) !== digest) problems.push(`Source changed without rebuilding: ${file}`); }
    catch { problems.push(`Build input is missing: ${file}`); }
  }
  if (!Object.keys(build.sources ?? {}).length) problems.push('No build input hashes.');
  if (problems.length) throw new Error(problems.join('\n') + '\nRun npm run build before loading or distributing this folder.');
  return build;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
    const build = await verifyBuild(root);
    console.log(`Verified release ${build.version}, build ${build.fingerprint}: bundle and ${Object.keys(build.sources).length} input hashes match.`);
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
