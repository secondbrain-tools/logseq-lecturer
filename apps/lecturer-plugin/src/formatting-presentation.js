/** View-only content entry and detail grouping; no tag or value writes. */
export function formattingEntry(model){
  if(model.context?.kind!=='contextual')return {label:'Edit properties',tab:'tag'};
  const kinds=(model.values.$content??[]).filter(k=>['code','image','video','diagram','table'].includes(k));
  const labels={code:'Code',image:'Image',video:'Video',diagram:'Diagram',table:'Table'};
  return {label:kinds.length?kinds.map(k=>labels[k]).join(' / ')+' formatting':null,tab:kinds[0]??'tag'};
}
export function codeDetail(spec){
  if(!spec.key.startsWith('code_')||['code_line_numbers','code_highlights'].includes(spec.key))return null;
  return spec.export?.target==='document'?'Document options':'Size and presentation';
}
