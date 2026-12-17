import MarkdownIt from 'markdown-it';

const markdown = new MarkdownIt({html:false,typographer:true});
export function renderPage({name,title,source,template,layout}) {
  const sections = {body:source};
  if (name === 'index') {
    for (const section of source.trim().split(/^---\s*$/m)) {
      const [key,...text] = section.trim().split('\n');
      sections[key] = text.join('\n');
    }
  }
  const main = layout.replace(/\{\{(\w+)\}\}/g, (_,key) => {
    if (!sections[key]?.trim()) throw Error('Missing copy: '+key);
    return markdown.render(sections[key]);
  });
  return template.replace('{{title}}',markdown.utils.escapeHtml(title))
    .replace('{{page}}',name).replace('{{main}}',()=>main);
}
