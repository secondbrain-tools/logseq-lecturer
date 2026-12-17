import {verifyExample} from './example.mjs';

const assets = ['style.css','mark.svg','dice.svg','dice-outline.png','dice-handout.png','dice-slide.png',
  'app-license.txt','tabler-license.txt','source-sans-pro-license.txt'];
const pages = [
  ['index','index.html','Logseq Lecturer'],
  ['installation','installation/index.html','Installation · Logseq Lecturer'],
  ['notices','notices/index.html','Notices · Logseq Lecturer'],
  ['404','404.html','Page not found · Logseq Lecturer']
];

export async function buildWebsite({read,write,digest,renderPage,reviewed}) {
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
  for (const asset of assets) output.set('assets/'+asset,await read('assets/'+asset));
  const template = (await read('templates/page.html')).toString();
  for (const [name,route,title] of pages) {
    const source = (await read('content/'+name+'.md')).toString();
    const layout = name === 'index' ? (await read('templates/home.html')).toString() : '<article>{{body}}</article>';
    output.set(route,renderPage({name,title,source,template,layout}));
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
