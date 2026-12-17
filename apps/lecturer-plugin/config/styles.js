/**
 * EDITOR STYLES - keyed by stable tag key, never by visible prefix or title.
 * Parents are applied before children; priority resolves multi-tag conflicts.
 * frame: CSS declarations on this block's outline container (includes children).
 * label: a non-interactive CSS badge; false disables it for this rule.
 * variants: conditional overrides using canonical property / choice keys.
 * Conditions: equals, includes, exists, gt, gte, lt, lte; combine with all / any.
 * No arbitrary graph content is interpolated into CSS.
 */
import {TONE_ICONS} from './tone-icons.js';
export default {
  version: 3,
  appearance: {
    views: {
      plain:{label:'Text',frame:{background:'transparent','border-inline-start-width':'0'}},
      card:{label:'Card',frame:{border:'1px solid var(--ls-border-color, #8795a4)','border-radius':'8px'}},
      callout:{label:'Callout',frame:{'border-inline-start-width':'4px'}},
      statement:{label:'Statement',frame:{'border-inline-start-width':'4px'}},
      hero:{label:'Hero',frame:{'border-top':'2px solid var(--ls-link-text-color, #397ca2)'}}
    },
    tones: {
      ...Object.fromEntries(['tip','question','exercise','solution','definition','example','summary'].map(key=>[key,{
        suffix:key[0].toUpperCase()+key.slice(1),frame:{'border-inline-start-color':TONE_ICONS[key].color}
      }])),
      neutral:{frame:{'border-inline-start-color':'var(--ls-border-color, #8795a4)'}},
      info:{suffix:'Information',frame:{'border-inline-start-color':'var(--ll-info, #2879aa)'}},
      success:{suffix:'Success',frame:{'border-inline-start-color':'var(--ll-success, #36865a)'}},
      warning:{suffix:'Warning',frame:{'border-inline-start-color':'var(--ll-warning, #ae7315)'}},
      danger:{suffix:'Danger',frame:{'border-inline-start-color':'var(--ll-danger, #b54d4d)'}},
      important:{suffix:'Important',frame:{'border-inline-start-color':'var(--ll-important, #9264a4)'}}
    }
  },
  visibility: {
    presentation: { suffix:'Presentation only' },
    document: { suffix:'Document only' },
    hidden: { suffix:'Hidden from output', frame:{'border-style':'dashed'} }
  },
  defaults: {
    frame: { 'box-sizing': 'border-box' },
    labelStyle: { 'font-size': '0.65rem', 'font-weight': '650', 'letter-spacing': '0.07em', 'text-transform': 'uppercase', 'line-height': '1.8', 'pointer-events': 'none', 'user-select': 'none', 'display': 'block', 'opacity': '0.75', 'margin-bottom': '0.35rem' }
  },
  tags: {
    publication: { priority: 10, label: 'Lecture', frame: { 'border-top': '2px solid var(--ls-link-text-color, #397ca2)', 'padding-top': '0.55rem', 'margin-top': '0.7rem' } },
    'publication-group': { priority: 10, label: 'Lecture group', frame: { 'border-inline-start': '3px double var(--ls-link-text-color, #397ca2)', 'padding-inline-start': '0.7rem' } },
    chapter: { priority: 20, label: 'Chapter', frame: { 'border-top': '1px solid var(--ls-border-color, #8795a4)', 'padding-top': '0.65rem', 'margin-top': '1rem' } },
    slide: {
      priority: 30, label: 'Slide',
      frame: { 'border': '1px solid var(--ls-border-color, #8795a4)', 'border-inline-start': '4px solid var(--ls-link-text-color, #397ca2)', 'border-radius': '8px', 'padding': '0.75rem', 'margin-top': '0.6rem', 'margin-bottom': '0.6rem', 'background': 'var(--ls-primary-background-color, transparent)' },
      variants: [
        { when: { property: 'slide_type', equals: 'title' }, label: 'Title slide', frame: { 'border-top': '3px solid var(--ls-link-text-color, #397ca2)' } },
        { when: { property: 'slide_layout', equals: 'columns' }, label: 'Slide / columns' },
        { when: { property: 'presentation_visibility', equals: 'hide' }, frame: { 'border-style': 'dashed' } }
      ]
    },
    block: { priority: 40, label:'Text', frame: { 'border-inline-start': '3px solid var(--ls-border-color, #8795a4)', 'border-radius': '5px', 'padding': '0.6rem 0.75rem', 'margin-block': '0.45rem', 'background': 'var(--ls-secondary-background-color, rgba(127,127,127,0.06))' } },
    group: {priority:50,label:'Group',frame:{'border-style':'dashed'}},
    table: {priority:50,label:'Table',frame:{'border-inline-start-style':'double'}},
    contents: {priority:50,label:'Contents'},
    bibliography: {priority:50,label:'Bibliography'},
    quote: { priority: 50, label: 'Quotation', frame: { 'border-inline-start-color': 'var(--ls-secondary-text-color, #8795a4)' } },
    'output-note': { priority: 50, label: 'Output note', frame: { 'border': '1px dashed var(--ls-border-color, #8795a4)' } },
    'browser-pane': { priority: 50, label: 'Browser pane / export metadata', frame: { 'border-inline-start-color': 'var(--ls-link-text-color, #397ca2)' } },
    'app-component': { priority: 50, label: 'App Component', frame: { 'border-inline-start-color': 'var(--ls-link-text-color, #397ca2)', 'border-inline-start-style': 'double' } },
    'design-profile': { priority: 50, label: 'Design profile', frame: { 'border-inline-start': '3px solid var(--ls-border-color, #8795a4)', 'padding-inline-start': '0.7rem' } }
  }
};
