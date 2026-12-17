/** Intended export plan, also usable by previews; does not create graph nodes. */
const has=(obj,key)=>obj[key]!==undefined&&obj[key]!==null&&obj[key]!=='';
const value=(local,parent,key,fallback)=>has(local,key)?local[key]:has(parent,key)?parent[key]:fallback;
const outputs=v=>v==='both'?['presentation','document']:[v];
export const localLegacyChapterExclusion=chapter=>chapter.chapter_contents===false||chapter.chapter_contents_outputs==='document';
export function contentsPlan(publication={},chapter={}, {manualChapterContents=false,manualDocumentContents=false}={}) {
  const manual=new Set(manualChapterContents===true?['presentation','document']:manualChapterContents||[]);
  const chapterOutputs=outputs(value(chapter,publication,'chapter_contents_outputs','presentation')).filter(target=>!manual.has(target));
  const legacyEnabled=value(chapter,publication,'chapter_contents',false);
  const mode=value(chapter,publication,'chapter_start_mode',null);
  const presentationMode=mode&&!has(chapter,'chapter_start_mode')&&localLegacyChapterExclusion(chapter)?'off':mode;
  const documentEnabled=legacyEnabled&&chapterOutputs.includes('document');
  const presentationEnabled=presentationMode===null
    ? legacyEnabled&&chapterOutputs.includes('presentation')
    : presentationMode!=='off';
  return {
    document:{enabled:!manualDocumentContents&&(publication.document_contents??true),placement:'after-title',depth:publication.document_contents_depth??2,outputs:['document']},
    chapter:{enabled:documentEnabled||presentationEnabled,placement:'chapter-start',
      outputs:presentationMode===null?chapterOutputs:['presentation','document'].filter(target=>target==='presentation'?presentationEnabled:documentEnabled),
      ...(presentationMode!==null&&{presentationMode}),
      depth:value(chapter,publication,'chapter_contents_depth',1),highlightCurrentChapter:value(chapter,publication,'chapter_contents_highlight',true),
      image:value(chapter,publication,'chapter_contents_image',null),imagePosition:value(chapter,publication,'chapter_contents_image_position','right')}
  };
}
