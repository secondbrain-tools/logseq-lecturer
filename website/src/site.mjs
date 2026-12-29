import {verifyExample} from './example.mjs';

const assets = ['style.css','mark.svg','dice.svg','dice-outline.png','dice-ribbon.png','dice-handout.png','dice-slide.png',
  'app-license.txt','tabler-license.txt','source-sans-pro-license.txt'];
const pages = [
  ['index','index.html','Logseq Lecturer','home'],
  ['dice','examples/dice/index.html','Interactive Component Example: Dice Experiment · Logseq Lecturer','dice'],
  ['installation','installation/index.html','Installation · Logseq Lecturer'],
  ['notices','notices/index.html','Notices · Logseq Lecturer'],
  ['404','404.html','Page not found · Logseq Lecturer']
];

export async function buildWebsite({read,write,digest,renderPage,reviewed,guide}) {
  const files = new Map();
  const base = 'examples/dice/';
  const inventory = JSON.parse(await read(base+'inventory.json'));
  for (const [file,hash] of Object.entries(inventory)) {
    const bytes = await read(base+file);
    if (digest(bytes) !== hash) throw Error('Example digest mismatch: '+file);
    files.set(file,bytes);
  }
  verifyExample(files,reviewed);
  const output = new Map([...files].map(([file,bytes]) => [base+file,bytes]));
  if (guide) {
    for (const [file,bytes] of guide) output.set('docs/'+file,bytes);
  }
  for (const asset of assets) output.set('assets/'+asset,await read('assets/'+asset));
  const template = (await read('templates/page.html')).toString();
  for (const [name,route,title,layoutFile] of pages) {
    const source = (await read('content/'+name+'.md')).toString();
    const layout = layoutFile ? (await read('templates/'+layoutFile+'.html')).toString() : '<article>{{body}}</article>';
    let html = renderPage({name,title,source,template,layout});
    if (!guide) {
      // The standalone Node build links to the same chapters in the source repository.
      const sourceRoot = 'https://github.com/secondbrain-tools/logseq-lecturer/blob/main/user-doc/';
      html = html.replace(/href="\/docs\/(?:([a-z-]+)\.html)?"/g,
        (_,chapter) => 'href="'+sourceRoot+(chapter || 'README')+'.md"');
    }
    output.set(route,html);
  }
  for (const [,route] of pages) {
    const html = output.get(route);
    if (/\{\{|\b(TODO|TBD)\b/.test(html)) throw Error('Unfilled content in '+route);
    for (const [,link] of html.matchAll(/(?:href|src)="(\/[^"]*|#[^"]*)"/g)) {
      const [pathname,anchor] = link.split('#');
      const target = pathname ? pathname.slice(1)+(pathname.endsWith('/')?'index.html':'') : route;
      if (!output.has(target) || (anchor && !output.get(target).includes('id="'+anchor+'"')))
        throw Error('Broken link in '+route+': '+link);
    }
  }
  await write(output);
}
