import { PROPERTY_GLYPHS } from './glyphs.js';
import { extendDesignSchema } from './design-schema.js';
import { extendEditorSchema } from './editor-schema.js';
import { addPropertyHelp } from './property-help.js';
import { extendAuthoringSemantics } from './authoring-semantics.js';
import { extendSourceSchema } from './source-schema.js';
import { restrictAuthoringScope } from './authoring-scope.js';
/**
 * AUTHORING SCHEMA - the main extension point.
 *
 * key: permanent machine identity; NEVER change after release.
 * name: visible suffix; the UI prefix is added separately.
 * parents: tag inheritance ("is a kind of"), NOT outline containment.
 * contexts: suggested nearest outline contexts; guidance, not a restriction.
 * properties: keys from properties below. Inherited fields are automatic.
 * abstract: a catalogue heading; omitted from the normal tag chooser.
 *
 * Property types: default (text), number, checkbox, url, node, date.
 * choices: optional [{key, label}] for text fields; installed as native choices.
 * tag.defaults initializes missing values only when that tag is newly applied
 * or the author explicitly chooses Apply missing defaults. It is not inheritance.
 * nativeDefaultChoice is a single-choice native default on the property definition.
 */
const choices = (...pairs) => pairs.map(([key, label]) => ({ key, label }));
const text = (key, label, extra = {}) => ({ key, label, type: 'default', cardinality: 'one', ...extra });
const enumeration = (key, label, pairs, extra = {}) => text(key, label, { choices: choices(...pairs), ...extra });
const visibility = [['inherit', 'Inherit'], ['show', 'Show'], ['hide', 'Hide']];

const schema = {
  version: 4,
  properties: [
    enumeration('outputs', 'Outputs', [['presentation', 'Presentation'], ['document', 'Document']], { cardinality: 'many' }),
    { key: 'design_profile', label: 'Design profile', type: 'node', cardinality: 'one', nodeTags: ['design-profile'] },
    enumeration('structure', 'Structure', [['flat', 'Flat slides'], ['chapters', 'Chapters and slides']]),
    text('author', 'Author'), text('subtitle', 'Subtitle'), text('date_label', 'Date label'),
    enumeration('date_mode', 'Date', [['generation', 'Generated'], ['fixed', 'Custom'], ['custom', 'Custom label'], ['none', 'None']], {previousLabels:['Date source']}),
    {key:'publication_date', label:'Custom date', previousLabels:['Publication date'], type:'date', cardinality:'one'},
    text('preset_id', 'Preset ID'), text('description', 'Description'),
    enumeration('numbering', 'Numbering', [['inherit', 'Inherit'], ['none', 'None'], ['decimal', '1, 2, 3'], ['roman', 'i, ii, iii'], ['alpha', 'a, b, c']]),
    enumeration('chapter_heading', 'Chapter heading', visibility),
    enumeration('repeat_chapter_heading', 'Repeat chapter heading', [['inherit', 'Inherit'], ['first', 'First slide only'], ['every', 'Every slide']]),
    enumeration('slide_type', 'Slide type', [['standard', 'Standard'], ['title', 'Title']]),
    enumeration('slide_layout', 'Layout', [['flow', 'Flow'], ['stack', 'Stack'], ['columns', 'Columns'], ['rows', 'Rows'], ['split-x', 'Side by side'], ['split-y', 'Top and bottom']]),
    enumeration('placement', 'Placement', [['inherit', 'Inherit'], ['start', 'Start'], ['center', 'Center'], ['end', 'End'], ['stretch', 'Stretch']]),
    enumeration('transition', 'Transition', [['inherit', 'Inherit'], ['none', 'None'], ['fade', 'Fade'], ['slide', 'Slide'], ['convex', 'Convex'], ['concave', 'Concave'], ['zoom', 'Zoom']]),
    text('column_tracks', 'Column tracks'), text('row_tracks', 'Row tracks'),
    enumeration('visibility', 'Visibility', [['show', 'Show'], ['presentation', 'Presentation'], ['document', 'Document'], ['hidden', 'Hidden']]),
    enumeration('presentation_visibility', 'Presentation visibility', visibility, { deprecated: true }),
    enumeration('document_visibility', 'Document visibility', visibility, { deprecated: true }),
    enumeration('reveal_effect', 'Reveal effect', [['immediate', 'Immediate'], ['fade-in', 'Fade in'], ['fade-up', 'Fade up'], ['zoom-in', 'Zoom in'], ['fade-in-then-out', 'Fade in then out']]),
    { key: 'reveal_step', label: 'Reveal step', type: 'number', cardinality: 'one', integer: true, min: 0 },
    enumeration('child_reveal', 'Child reveal', [['with-parent', 'With parent'], ['immediately', 'Immediately']]),
    enumeration('sequence_mode', 'Sequence mode', [['none', 'None'], ['slides', 'Slide sequence'], ['overlay', 'Overlay sequence']]),
    enumeration('advance_mode', 'Advance mode', [['manual', 'Manual'], ['automatic', 'Automatic']]),
    { key: 'advance_interval', label: 'Advance interval (ms)', type: 'number', cardinality: 'one', min: 0 },
    { key: 'animation_duration', label: 'Animation duration (ms)', type: 'number', cardinality: 'one', min: 0 },
    enumeration('callout_kind', 'Kind', [['info', 'Information'], ['warning', 'Warning'], ['success', 'Success'], ['important', 'Important']]),
    text('quote_author', 'Attribution'),
    enumeration('note_outputs', 'Note outputs', [['presentation', 'Presentation'], ['document', 'Document']], { cardinality: 'many' }),
    { key: 'browser_url', label: 'URL', type: 'url', cardinality: 'one' },
    text('domain_preset', 'Domain preset'), text('project_directory', 'Project directory'),
    { key: 'port', label: 'Port', type: 'number', cardinality: 'one', integer: true, min: 1, max: 65535 },
    text('icon', 'Icon'),
    text('app_component_app_id', 'App ID', { export: {path:'appComponent.appId',target:'presentation',legacy:[]} }),
    text('app_component_id', 'Component ID', { export: {path:'appComponent.id',target:'presentation',legacy:[]} }),
    { key: 'document_columns', label: 'Document columns', type: 'number', cardinality: 'one', integer: true, min: 1, max: 2 },
    { key: 'page_break', label: 'Page break before', type: 'checkbox', cardinality: 'one' }
  ],
  tags: [
    { key: 'node', name: 'Node', abstract: true, parents: [], properties: [], description: 'All Logseq Lecturer schema types.' },
    { key: 'structure', name: 'Structure', abstract: true, parents: ['node'], properties: [], description: 'Lecture structure. Inheritance does not imply containment.' },
    { key: 'publication', name: 'Lecture', parents: ['structure'], contexts: [], properties: ['outputs', 'design_profile', 'structure', 'author', 'subtitle', 'date_mode', 'publication_date', 'date_label', 'visibility'], description: 'One lecture, with presentation and/or document output.' },
    { key: 'publication-group', name: 'LectureGroup', parents: ['structure'], contexts: [], properties: ['description'], description: 'An ordered batch index. Add lecture references as child blocks.' },
    { key: 'chapter', name: 'Chapter', parents: ['structure'], contexts: ['publication'], properties: ['numbering', 'chapter_heading', 'repeat_chapter_heading', 'page_break', 'visibility'], description: 'A section containing slides or document content.' },
    { key: 'slide', name: 'Slide', parents: ['structure'], contexts: ['publication', 'chapter'], properties: ['slide_type', 'slide_layout', 'placement', 'transition', 'column_tracks', 'row_tracks', 'visibility', 'sequence_mode', 'advance_mode', 'advance_interval', 'animation_duration'], description: 'A slide. Its children are the slide content, not inherited tag subtypes.' },
    { key: 'block', name: 'Block', selectorLabel: 'Text', abstract: false, contexts: ['slide', 'chapter', 'publication'], parents: ['node'], properties: ['visibility', 'reveal_effect', 'reveal_step', 'child_reveal'], description: 'Generic content block with shared controls. Choose a Block type to specialize it. Ordinary text still needs no Lecturer tag.' },
    { key: 'callout', name: 'Block.Callout', parents: ['block'], contexts: ['slide', 'chapter', 'publication'], properties: ['callout_kind'], description: 'Visible information, warning, success or takeaway box. Not a speaker note.' },
    { key: 'question', name: 'Block.Question', parents: ['block'], contexts: ['slide', 'chapter', 'publication'], properties: [], description: 'A question presented to the audience.' },
    { key: 'exercise', name: 'Block.Exercise', parents: ['block'], contexts: ['slide', 'chapter', 'publication'], properties: [], description: 'An exercise or task for the audience.' },
    { key: 'quote', name: 'Block.Quote', parents: ['block'], contexts: ['slide', 'chapter', 'publication'], properties: ['quote_author'], description: 'A quotation with optional attribution.' },
    { key: 'output-note', name: 'Block.OutputNote', parents: ['block'], contexts: ['slide', 'chapter', 'publication'], properties: ['note_outputs'], description: 'Presenter/document notes; these remain visible while authoring.' },
    { key: 'browser-pane', name: 'Block.BrowserPane', parents: ['block'], contexts: ['slide'], properties: ['browser_url', 'domain_preset', 'project_directory', 'port', 'icon'], description: 'Browser-pane export metadata. The extension does not launch servers or embed sites.' },
    { key: 'app-component', name: 'Block.AppComponent', parents: ['block'], contexts: ['slide'], properties: ['app_component_app_id', 'app_component_id'], description: 'A component from a selected app. Child blocks are static fallback content.' },
    { key: 'configuration', name: 'Configuration', abstract: true, parents: ['node'], properties: [], description: 'Reusable Lecturer settings.' },
    { key: 'design-profile', name: 'DesignProfile', parents: ['configuration'], contexts: [], properties: ['preset_id', 'description', 'transition', 'document_columns'], description: 'A named profile referring to a Lecturer preset. Export resolution is separate.' }
  ]
};


extendDesignSchema(schema);
extendEditorSchema(schema);
extendSourceSchema(schema);

/** UI behavior is independent of property identity and native data types.
 * showWhen is evaluated in both the Lecturer inspector and inline outline controls.
 * hideWhenEmpty initializes the native empty-field setting; explicit user
 * changes are preserved on later installs. No hidden value is deleted.
 */
const animated = { any: ['fade-in','fade-up','zoom-in','fade-in-then-out'].map(equals => ({property:'reveal_effect',equals})) };
const sequence = { any: ['slides','overlay'].map(equals => ({property:'sequence_mode',equals})) };
const ui = {
  outputs:{group:'Lecture'}, design_profile:{group:'Lecture'}, structure:{group:'Lecture'},
  author:{group:'Metadata'}, subtitle:{group:'Metadata'},
  date_mode:{group:'Metadata',hideWhenEmpty:false,emptyLabel:'Generated (automatic)',help:'Generated is resolved at export. Custom reveals a calendar date. Custom label retains free text.'},
  publication_date:{group:'Metadata',showWhen:{property:'date_mode',equals:'fixed'}},
  date_label:{group:'Metadata',showWhen:{property:'date_mode',equals:'custom'}},
  preset_id:{group:'Profile'}, description:{group:'Metadata'},
  visibility:{group:'General', hideWhenEmpty:true, emptyLabel:'Use parent setting', help:'Show = both outputs; Presentation = presentation only; Document = document only; Hidden = neither. Export exclusion never hides content while authoring.'},
  slide_type:{group:'General',hideWhenEmpty:false}, slide_layout:{group:'Layout',hideWhenEmpty:false},
  placement:{group:'Layout',showWhen:{any:['stack','columns','rows','split-x','split-y'].map(equals=>({property:'slide_layout',equals}))}},
  column_tracks:{group:'Layout',showWhen:{property:'slide_layout',equals:'columns'}},
  row_tracks:{group:'Layout',showWhen:{property:'slide_layout',equals:'rows'}},
  transition:{group:'Animation',advanced:true},
  reveal_effect:{group:'Animation',hideWhenEmpty:false},
  reveal_step:{group:'Animation',showWhen:animated}, child_reveal:{group:'Animation',showWhen:animated},
  sequence_mode:{group:'Sequence',advanced:true}, advance_mode:{group:'Sequence',showWhen:sequence,advanced:true},
  advance_interval:{group:'Sequence',showWhen:{all:[sequence,{property:'advance_mode',equals:'automatic'}]},advanced:true},
  animation_duration:{group:'Sequence',showWhen:{property:'sequence_mode',equals:'overlay'},advanced:true},
  callout_kind:{group:'Content',hideWhenEmpty:false}, quote_author:{group:'Content'},
  note_outputs:{group:'Content'}, browser_url:{group:'Browser'}, domain_preset:{group:'Browser',advanced:true},
  app_component_app_id:{group:'Content',hideWhenEmpty:false}, app_component_id:{group:'Content',hideWhenEmpty:false},
  project_directory:{group:'Browser',advanced:true}, port:{group:'Browser',advanced:true}, icon:{group:'Browser',advanced:true},
  numbering:{group:'Chapter'},chapter_heading:{group:'Chapter',advanced:true},repeat_chapter_heading:{group:'Chapter',advanced:true},
  page_break:{group:'Document',advanced:true},document_columns:{group:'Document',advanced:true},
  presentation_visibility:{group:'Legacy visibility',advanced:true},document_visibility:{group:'Legacy visibility',advanced:true}
};
for (const p of schema.properties) p.ui = {hideWhenEmpty:true, ...(ui[p.key] ?? {group:'Other'}), ...p.ui};
schema.ui = { groups:['Layout','Appearance','Content','Table','Media','Code','Figure','Diagram','Sources','Contents','Lecture','General','Metadata','Chapter','Slide','Background','Animation','Sequence','Browser','Document','Text','Spacing','Output overrides','Design defaults','Theme','Composition','Profile','Compatibility','Other','Legacy visibility'] };
schema.selectors = [{key:'block-type',label:'Block type',parentTag:'block',includeParent:true,selection:'single',source:'actual-tags',nativeProperty:'block_type'}];
// Derive native choice keys from the same hierarchy as the panel's tag selector.
const blockKeys=new Set(['block']);
let changed=true; while(changed) {changed=false;for(const t of schema.tags)if(!blockKeys.has(t.key)&&t.parents.some(p=>blockKeys.has(p))){blockKeys.add(t.key);changed=true;}}
schema.properties.push(enumeration('block_type','Block type',schema.tags.filter(t=>blockKeys.has(t.key)&&!t.abstract).map(t=>[t.key,t.selectorLabel??t.name.split('.').at(-1).replace(/([a-z])([A-Z])/g,'$1 $2')]),{export:{path:'kind',target:'shared',legacy:['block']},ui:{group:'Content',hideWhenEmpty:false,help:'A native control synchronized with the actual Block tag while Lecturer is active. Tags remain authoritative for export.'}}));
for(const c of schema.properties.find(p=>p.key==='block_type').choices)c.legacy=Boolean(schema.tags.find(t=>t.key===c.key)?.legacy);
// A Logo has no meaning outside a Design profile, so the selector offers it only there.
schema.properties.find(p=>p.key==='block_type').choices.find(c=>c.key==='logo').contexts=['design-profile'];
schema.tags.find(t=>t.key==='block').properties.unshift('block_type');
schema.tags.find(t=>t.key==='publication').defaults={outputs:['presentation','document'],structure:'chapters',date_mode:'generation'};
schema.properties.find(p=>p.key==='structure').nativeDefaultChoice='chapters';
// Display labels migrate, but choice keys and UUIDs remain stable.
const dateModes=schema.properties.find(p=>p.key==='date_mode');
dateModes.choices.find(c=>c.key==='generation').previousLabels=['Date of generation'];
dateModes.choices.find(c=>c.key==='fixed').previousLabels=['Fixed date'];
// One importance order is shared by outline controls and the inspector.
const importance={slide_layout:10,block_type:5,outputs:10,structure:20,slide_type:20,
  placement:21,column_tracks:22,row_tracks:23,callout_kind:21,quote_author:21,
  note_outputs:21,browser_url:21,date_mode:30,publication_date:31,date_label:32,
  reveal_effect:30,reveal_step:31,child_reveal:32,design_profile:40,
  transition:40,sequence_mode:50,advance_mode:51,advance_interval:52,animation_duration:53,
  author:50,subtitle:60,visibility:90};
for(const p of schema.properties)p.ui.order=importance[p.key]??p.ui.order??70;
// Compact controls. Conditional fields disclose even if their stored value is empty.
const inline=['slide_layout','slide_type','block_type','reveal_effect','outputs','structure','date_mode','callout_kind','quote_author','note_outputs','browser_url'];
for(const p of schema.properties)p.ui.inline=p.ui.inline??(inline.includes(p.key)||Boolean(p.ui.showWhen));

// Explicitly retired associations, not a general remove-everything migration.
// Values/definitions survive; exact conversions are a separate user action.
schema.retiredAssociations = ['slide','block'].map(tag => ({tag,properties:['presentation_visibility','document_visibility']}));
const groupGlyphs={Appearance:'block',Layout:'layout',Table:'rows',Media:'image',Code:'code',Figure:'image',Diagram:'structure',Sources:'book',Contents:'structure',Theme:'profile',Composition:'plug','Design defaults':'profile','Output overrides':'outputs',Spacing:'align',Slide:'slide',Background:'image',Text:'text',Document:'page-break'};
for(const p of schema.properties)if(p.ui.glyph===undefined)p.ui.glyph=PROPERTY_GLYPHS[p.key]??groupGlyphs[p.ui.group]??'property';
for (const [field, previous] of [
  ['contents_scope', 'Whole publication'],
  ['bibliography_scope', 'Publication']
]) {
  const choice = schema.properties.find(p=>p.key===field).choices.find(c=>c.key==='publication');
  choice.previousLabels = [previous];
}
addPropertyHelp(schema);
schema.ui.groups.push('Source records');
restrictAuthoringScope(schema);
extendAuthoringSemantics(schema);
export default schema;
