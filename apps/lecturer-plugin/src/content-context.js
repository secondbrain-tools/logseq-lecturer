import {attr} from './model.js';
/** Read-only authoring hints. Code examples never become graph metadata. */
export function detectContent(text='') {
  const kinds=new Set(),languages=new Set(),outside=[];
  let fence=null;
  for(const line of String(text).split(/\r?\n/)) {
    if(fence) {
      if(new RegExp(`^\\s{0,3}${fence.char}{${fence.length},}\\s*$`).test(line))fence=null;
      continue;
    }
    const open=line.match(/^\s{0,3}(`{3,}|~{3,})\s*([^\s`]*)/);
    if(open){fence={char:open[1][0],length:open[1].length};const language=open[2].toLowerCase();if(language==='mermaid')kinds.add('diagram');else{kinds.add('code');if(language)languages.add(language);}continue;}
    // Properties are not content and inline code is never media syntax.
    if(/^\s*[\w.-]+::/.test(line))continue;
    outside.push(line.replace(/(`+)([^`]|(?!\1)`)*?\1/g,'').replace(/\\[!$`]/g,''));
  }
  const body=outside.join('\n');
  const image=/!\[(?:\\.|[^\]\\])*\]\(([^\n]+?)\)|!\[([^\]]*)\]\[([^\]]*)\]/g;
  for(const match of body.matchAll(image)) {
    const source=(match[1]??'').split(/[?#]/)[0].replace(/[)>"'\s]+$/,'');
    kinds.add(/\.(mp4|webm|ogg|mov|m4v)$/i.test(source)?'video':'image');
  }
  if(/<video\b/i.test(body))kinds.add('video');
  if(/<img\b/i.test(body))kinds.add('image');
  if(/\{\{\s*renderer\s+:?drawio\b/i.test(body)||/^\s*\{\{\s*renderer\s*:(bermaid|mermaid(?:_[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12})?)\s*(?:,[^{}]*)?\}\}\s*$/i.test(body))kinds.add('diagram');
  if(/\$[^$\n]+\$|\$\$[\s\S]*?\$\$|\\\(|\\\[/.test(body))kinds.add('math');
  if(/^\s*\|?.+\|.+\n\s*\|?\s*:?-{3,}:?\s*\|/m.test(body))kinds.add('table');
  return {kinds:[...kinds],languages:[...languages]};
}
export function withContentContext(values,node,types=[],references=new Map()) {
  const text=node?.['block/title']??node?.[':block/title']??node?.title??node?.content??'';
  const display=String(attr(node,'logseq.property.node/display-type')??'').replace(/^:/,'');
  const language=attr(node,'logseq.property.code/lang');
  const lang=typeof language==='string'?language.toLowerCase():'';
  const content=display==='code'
    ? lang==='mermaid'?{kinds:['diagram'],languages:[]}:{kinds:['code'],languages:lang?[lang]:[]}
    : display==='math'?{kinds:['math'],languages:[]}:detectContent(text);
  for(const entity of [node,...references.values()]) {
    const extension=String(attr(entity,'logseq.property.asset/type')??'').toLowerCase().replace(/^:/,'');
    const kind=['mp4','webm','mov','ogg','m4v'].includes(extension)?'video':['svg','drawio'].includes(extension)?'diagram':['png','jpg','jpeg','gif','webp'].includes(extension)?'image':null;
    if(kind&&!content.kinds.includes(kind))content.kinds.push(kind);
  }
  return {...values,$content:content.kinds,$languages:content.languages,$types:types,
    $hasChildren:Boolean((node?.children??node?.['block/children']??[]).length),
    $kind:values.block_type==='table'?'table':'content'};
}
