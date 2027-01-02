/** Help is schema data, shared by all authoring surfaces and the export contract. */
const properties={
  outputs:'Choose which outputs to generate: an interactive presentation, a paginated document, or both.',
  structure:'Choose whether slides are direct children of the lecture or organized inside chapters.',
  ...Object.fromEntries(['footer_left','footer_center','footer_right'].map(key=>[key,'Text shown on this side of the Slide footer. Placeholders: {title} the title, {subtitle} the subtitle, {author} the author, {date} the date in the Date format, {chapter} the number and title of the current Chapter, {slide} the number of the Slide, {slides} the number of Slides; {none} alone shows nothing. Leave empty to use the Design profile’s text or the Template default.'])),
  author:'Author name printed in lecture metadata and supported title templates.',subtitle:'Secondary title text used by the lecture template.',
  design_profile:'Reference a reusable DesignProfile. Explicit local values override the applicable profile defaults when the Lecturer app reads them.',
  description:'A short description for people editing or selecting this configuration.',preset_id:'Lecturer preset identifier selecting a prepared template composition.',
  slide_variant:'Colours of a whole Slide in the Presentation. Inverse swaps the text colour and the background of the Theme, for a Slide that stands out or light text on a dark photo. On a Lecture or a Design profile it is the default of all Slides; a Slide can still be Standard. Images, diagrams and code keep their colours, and the PDF does not change.',
  logo_use:'Where this logo is shown. Title Slide also covers the title block of the document; Corner is the top right corner of every other Slide. A logo for one place comes before a logo for all places.',
  logo_slides:'The Slides that show this logo. Dark means a Slide whose text is lighter than its background, for example an inverse Slide. A logo for light or dark Slides comes before a logo for all Slides.',
  slide_type:'Title uses the template’s title-slide treatment. Only the confirmed first slide is shown by default; other slides can reveal this field through +. Existing types are preserved.',
  slide_layout:'Arrange this node’s direct children in the presentation. Child groups can have their own layouts. This selection does not change document layout.',
  layout_common:'Arrange direct children with a shared layout intention for both outputs. An output-specific layout takes precedence.',
  document_layout:'Arrange direct children in the document. Independent of the presentation layout; support depends on the eventual document renderer.',
  column_tracks:'Widths of the direct child columns, in outline order. Example: 1fr 2fr gives the second column twice the first’s width. Custom tracks take precedence over a preset ratio.',
  row_tracks:'Heights of the direct child rows, in outline order. Example: 1fr 2fr. Custom tracks take precedence over a preset ratio.',
  reveal_effect:'How this block becomes visible during a presentation. Independent of appearance and layout. Document output keeps the content visible.',
  reveal_step:'Zero-based presentation fragment index. Blocks with the same index reveal together; an unset index follows the normal sequence.',
  child_reveal:'Whether children join this block’s reveal step or are visible before it. Does not create or reorder child blocks.',
  transition:'Transition used when entering this slide. Inherit follows the presentation’s configured transition.',
  sequence_mode:'Present children as a sequence of slides or overlays instead of ordinary static child content.',
  advance_mode:'Choose whether a sequence advances through audience input or automatically after the configured interval.',
  advance_interval:'Milliseconds between automatically advanced sequence steps. 1000 ms equals one second.',animation_duration:'Duration of the overlay animation in milliseconds; independent of the automatic advance interval.',
  table_orientation:'Describe how the existing outline supplies table data: direct children represent columns or rows. Changing View only changes styling.',
  table_columns:'Choose content-driven or equal-width table columns. A dedicated image column retains its own width.',
  table_density:'Choose standard or compact cell spacing without changing table data.',table_width:'Choose how much horizontal space the table occupies.',
  table_image_position:'Place images within or beside table cells. Available positions depend on the row/column orientation.',
  quote_author:'Attribution printed with this quotation. Citation references can remain in the authored text.',
  note_outputs:'Choose whether the note is sent to presentation speaker notes, the document, or both.',
  browser_display:'Browser shows named tabs and addresses. Focus starts with compact tabs. Embed shows one page alone.',
  browser_size:'Fill shares the space left on the Slide. Fit caps the page at 380 px.',
  browser_height:'Enter a positive length such as 320px or 18rem.',
  browser_initial:'Shown entries occupy space immediately. Tab only entries open on demand.',
  browser_locked:'Keep this visible entry in place when switching tabs.',
  browser_session:'Name a session to share keyed pages across Slides in this deck.',
  browser_page_key:'Give matching destinations in the same Browser session the same key to keep their state.',
  browser_service:'Use a runtime ID selected in Composition, such as vite. Enable it in the desktop app.',
  project_source:'Use a runtime directory or a named Project configured locally under Workspaces.',
  project_key:'Enter a portable Project ID such as sampling. Choose the folder in Workspaces.',
  project_action:'Leave unset for ordinary Projects. Replace can discard live work. Add keeps existing files. Continue uses the current copy.',
  project_step:'Enter a prepared step ID such as 01-starter. Confirm the change in the desktop app.',
  browser_source:'Choose a destination. Preview and Code server need an authorized session.',
  browser_url:'Absolute URL of the exported browser pane. The authoring extension does not open it or start a server.',
  domain_preset:'Named Lecturer preset for browser-pane domains.',project_directory:'Relative project directory under the selected code-server runtime resources.',port:'Port used by the browser-pane export workflow; from 1 to 65535.',icon:'A short text symbol for this page.',
  chapter_heading:'Control whether chapter headings appear in the presentation. Leave unset to use the lecture default.',repeat_chapter_heading:'Choose whether a chapter heading appears on its first slide or on every slide.',
  toc_depth:'Number of heading levels in this Contents block in document output. 1 lists chapters; larger values include subsections. Presentation uses its separate depth setting.',toc_highlight:'Emphasize the chapter containing this Contents block in presentation output.',
  bibliography_enabled:'Enable bibliography generation from citation references in the lecture.',bibliography_style:'Select the bibliography formatting convention used by document output.',citation_style:'Choose author/year citation markers or numeric citation markers for the presentation.',
  slide_bibliography:'Add a list of sources cited on each slide. The list remains outside ordinary layout cells.',
  code_line_numbers:'Show line numbers next to code in presentation output.',code_highlights:'Highlight code lines or ranges. Use 1,3-5 for one step or 1-3|5-8 for successive presentation steps.',
  code_break_lines:'Lecturer line-break specification used when splitting long code in the document.',
  presentation_figure_caption:'Caption for the presentation. Clear it to leave the slides unnumbered for this figure.',
  document_figure_caption:'Caption for the document. Clear it to omit this figure from the document numbering.',
  figure_caption:'Caption for this figure. Citation markers can stay inside the caption.',figure_label:'Stable reference label used to link to this figure from the content.',figure_reference:'Optional text used when referring to this figure.',
  auto_animate:'Animate matching elements between compatible adjacent slides. Element matching and rendering are handled by the presentation template.',
  document_columns:'Number of text columns in the paginated document. This does not set the number of child columns in a slide layout.',
  legacy_properties:'Additional Lecturer property:: value lines for custom extensions. Preserved as data for the future adapter.',
  view:'Visual treatment of this block. It does not change content, child arrangement or reveal behavior.',tone:'Optional emphasis such as information, success or warning. Independent of View.',
};
const layouts={flow:'Keep children in normal reading order.',stack:'Place children in one shared area; use Placement for alignment.',columns:'Place direct children next to each other. Each direct child is one column.',rows:'Place direct children below each other. Each direct child is one row.','split-x':'A two-part side-by-side layout, compatible with the existing split layout.','split-y':'A two-part top/bottom layout, compatible with the existing split layout.','centered-stack':'Keep a bounded stack centered at the selected vertical position.'};
const views={plain:'Use plain content styling.',card:'Draw a card around the block.',callout:'Use a highlighted callout surface; Tone supplies its emphasis.',statement:'Emphasize a short key statement.',hero:'Use a prominent lead or focal treatment.'};
const tones={neutral:'Use neutral styling without a semantic emphasis.',info:'Mark explanatory or supporting information.',success:'Mark a positive result or successful outcome.',warning:'Draw attention to a caution or potential problem.',danger:'Mark a serious problem or failure.',important:'Emphasize a key point or takeaway.',
  tip:'Offer practical advice.',question:'Invite a response.',exercise:'Give the audience a task.',
  solution:'Present an answer or worked solution.',definition:'Explain the meaning of a term.',
  example:'Illustrate a concept.',summary:'Recap the main points.'};
const groupHelp={
  Appearance:'Control the visual treatment while preserving the content and child layout.',Table:'Control table presentation without rewriting its source cells.',Media:'Control the media frame; the asset source and alternative text remain in the content.',Code:'Control code presentation; program text and language remain in the code fence.',Figure:'Control captions and figure references.',Diagram:'Control diagram layer reveals and the viewport used during presentation steps.',Sources:'Control generated references and source lists; citations remain in content.',Text:'Control typography and list treatment for this output.',Spacing:'Set spacing around or inside this block; CSS shorthand accepts one to four values.',Slide:'Control the slide frame and decoration.',Document:'Control paginated document formatting.',Theme:'Define a reusable design token; interpretation belongs to the selected template.',Composition:'Select Lecturer artifact identifiers used to assemble an output.',Compatibility:'Preserve an existing Lecturer setting for the future adapter.',Contents:'Control a generated table of contents. Generation is connected in the later Lecturer integration.'
};
export function addPropertyHelp(schema) {
  for(const p of schema.properties){
    const path=p.export?.path??'',name=p.label.replace(/^(Presentation |Document |Shared )/,'');
    let help=properties[p.key]??p.ui?.help;
    if(!help&&path.startsWith('layout.'))help=path.endsWith('ratio')?'Preset sizes for the first and second child tracks. Custom track lists take precedence.':path.endsWith('gap')?'Space between direct child layout cells. Choose Custom for an explicit length.':path.endsWith('gapCustom')?'Explicit space between child layout cells, for example 1rem or 12pt.':path.endsWith('columns')?properties.column_tracks:path.endsWith('rows')?properties.row_tracks:'Align children inside their layout cells; independent of the reading order.';
    if(!help&&path.startsWith('defaults.'))help=`Set the reusable ${name.toLowerCase()} for descendants of the matching content type. Local fields override this design default; Start values instead write local values.`;
    if(!help&&p.validation==='length')help=`Set ${name.toLowerCase()} as a length, for example 80%, 12cm or 2rem. Leave unset to follow the applicable default.`;
    if(!help)help=`${name}. ${groupHelp[p.ui?.group]??'Set a local value; leave it unset to use the applicable default.'}`;
    p.ui={...p.ui,help};
    for(const c of p.choices??[]){
      let detail;
      if(path.endsWith('layout')||path==='layout.mode'||path.startsWith('defaults.')&&path.endsWith('.layout'))detail=layouts[c.key];
      if(path.endsWith('.view'))detail=views[c.key]??(c.key.startsWith('table-')?`Use the ${c.label.replace('Table: ','').toLowerCase()} table design while keeping the same table data and orientation.`:undefined);
      if(path.endsWith('.tone'))detail=tones[c.key];
      if(p.key==='block_type')detail=schema.tags.find(t=>t.key===c.key)?.description;
      if(path==='layout.ratio')detail={equal:'Give the first two tracks equal space.','one-two':'Give the second track twice as much space as the first.','two-one':'Give the first track twice as much space as the second.',custom:'Use an explicit track list to size each child separately.'}[c.key];
      if(p.key==='table_orientation')detail=c.key==='columns'?'Each direct child supplies a table column.':'Each direct child supplies a table row.';
      if(p.key==='numbering')detail={inherit:'Follow the lecture or template numbering style.',none:'Do not print chapter numbers.',decimal:'Number chapters 1, 2, 3, …',roman:'Number chapters i, ii, iii, …',alpha:'Number chapters a, b, c, …'}[c.key];
      if(p.key==='slide_type')detail=c.key==='title'?'Use the template’s lecture title treatment.':'Use the normal content-slide treatment.';
      if(p.key==='reveal_effect')detail=c.key==='immediate'?'Show the block from the start, without a reveal step.':c.key==='custom'?'Use a named custom fragment effect supplied by the template.':`Use the ${c.label.toLowerCase()} animation when this block’s reveal step is reached.`;
      if(p.key==='transition')detail=c.key==='none'?'Switch slides without an animated transition.':c.key==='inherit'?'Follow the lecture or template transition.':`Use the ${c.label.toLowerCase()} slide transition.`;
      if(p.key.includes('outputs')||p.key==='outputs')detail={presentation:'Include in presentation output.',document:'Include in paginated document output.',both:'Include in both presentation and document output.'}[c.key];
      if(p.key==='citation_style')detail={'author-year':'Mark citations with the author and year, for example (Miller 2024).',numeric:'Mark citations with numbers, for example [3], that point to the numbered bibliography.'}[c.key];
      if(p.key==='structure')detail={flat:'Slides are direct children of the lecture, without chapters.',chapters:'Slides are organized inside chapters.'}[c.key];
      if(p.key==='date_mode')detail={generation:'Use the date on which the output is generated.',fixed:'Use the fixed date entered beside it.',custom:'Use the text entered beside it, for example Summer term 2026.',none:'Print no date on the title page.'}[c.key];
      if(p.key==='outputs'&&c.key==='none')detail='Existing value that disables every output. It is no longer offered; Reset restores both outputs.';
      if(c.key==='inherit'&&!detail)detail='Use the applicable parent, lecture or template default.';
      if(c.legacy)detail=`Compatibility value retained for existing content. ${detail??'Its earlier interpretation is preserved until an explicit migration.'}`;
      c.help=c.help??detail??`${c.label} — ${help}`;
    }
  }
}
