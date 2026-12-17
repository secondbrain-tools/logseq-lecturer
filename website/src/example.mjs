const title = 'Logseq Lecturer in 18 slides';

export function selectLecture(report) {
  if (report.schema !== 'logseq-lecturer/cli-v1' || report.command !== 'generate' || report.status !== 'ok')
    throw Error('Run npm run demo:generate successfully before refreshing the website');
  const matches = report.result.publications.filter(item => item.title === title);
  if (matches.length !== 1 || matches[0].status !== 'committed')
    throw Error('Expected exactly one committed ' + title);
  const { presentation, document } = matches[0].targets;
  if (presentation?.status !== 'fresh' || document?.status !== 'fresh' ||
      !presentation.snapshotId || presentation.snapshotId !== document.snapshotId)
    throw Error('Presentation and document must have the same fresh snapshot');
  if (presentation.entrypoint !== 'presentation/index.html' || !/^document\/[^/\\]+\.pdf$/.test(document.entrypoint))
    throw Error('Unexpected presentation or document entrypoint');
  return matches[0];
}

export async function refreshExample(io, reviewed) {
  const {directory, targets} = selectLecture(await io.readReport());
  const files = new Map();
  for (const [name, target] of Object.entries({presentation:targets.presentation,document:targets.document})) {
    const seen = new Set();
    for (const entry of target.dependencies) {
      if (!entry.path.startsWith(name + '/') || seen.has(entry.path) || !safePath(entry.path))
        throw Error('Unsafe or duplicate path: ' + entry.path);
      seen.add(entry.path);
      const relative = entry.path.slice(name.length + 1);
      const asset = /^assets\/[a-f0-9]{64}\.(png|svg)$/.test(relative);
      if (name === 'document' ? entry.path !== target.entrypoint : !asset && !reviewed.includes(relative)) continue;
      let bytes = await io.readVerifiedFile(directory,entry);
      // The desktop Preview session would poll an API that static hosts do not serve.
      if (entry.path === 'presentation/index.html') {
        bytes = Buffer.from(bytes.toString()
          .replace(/ data-lecturer-context="[^"]*"/g,'')
          .replace('<script src="resources/runtime/native-session.js"></script>',''));
      }
      files.set(name === 'document' ? 'handout.pdf' : entry.path,bytes);
    }
  }
  verifyExample(files,reviewed);
  await io.replaceExample(files);
}

export function safePath(name) {
  return !name.includes('\\') && !name.includes(':') && name.split('/').every(part => part && part !== '.' && part !== '..');
}

export function verifyExample(files,reviewed) {
  for (const name of ['handout.pdf', ...reviewed.map(file => 'presentation/' + file)]) {
    if (!files.has(name)) throw Error('Missing example file: ' + name);
  }
  if (!files.get('handout.pdf').subarray(0,5).equals(Buffer.from('%PDF-'))) throw Error('Invalid handout.pdf');
  for (const [name,bytes] of files) {
    if (name === 'handout.pdf') continue;
    if (!safePath(name) || !name.startsWith('presentation/') ||
      !(reviewed.includes(name.slice(13)) || /^presentation\/assets\/[a-f0-9]{64}\.(png|svg)$/.test(name)))
      throw Error('Unreviewed example path: ' + name);
    if (!/\.(css|js|html)$/.test(name)) continue;
    const source = bytes.toString().replace(/\/\*[\s\S]*?\*\//g,'');
    if (name.endsWith('.html') && /data-lecturer-context|native-session\.js|file:\/\/|\/home\/|localhost:|127\.0\.0\.1/.test(source))
      throw Error('Unexpected local session or path in ' + name);
    const patterns = name.endsWith('.js') ? [/\b(?:from|import)\s*['"](\.[^'"]+)['"]/g] :
      [/url\(\s*['"]?([^'")\s]+)/g, /(?:src|href|data-background-image)="([^"]+)"/g, /"(\.\/apps\/[^"]+\.js)"/g];
    for (const pattern of patterns) for (const [,ref] of source.matchAll(pattern)) {
      if (/^(data:|#|https?:|mailto:)/.test(ref)) continue;
      const url = new URL(ref,'https://example.invalid/' + name);
      if (url.host !== 'example.invalid' || !files.has(url.pathname.slice(1)))
        throw Error(name + ' references a missing resource: ' + ref);
    }
  }
}
