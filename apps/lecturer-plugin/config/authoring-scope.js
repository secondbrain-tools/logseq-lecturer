/** M1-06 active input boundary. Definitions and existing graph values survive. */
export function restrictAuthoringScope(schema) {
  const retired=['callout_kind','presentation_visibility','document_visibility','legacy_column_width','legacy_properties',
    // Replaced by Media size (unify-media-sizing); stored values are kept, not converted.
    'media_width','media_height','presentation_media_autoscale',
    // Presentation compatibility inputs and chapter overview (refine-content-ribbons); stored values are kept, not converted.
    'position','float_position','table_custom_classes','background_size',
    'chapter_contents','chapter_contents_outputs','chapter_contents_depth','chapter_contents_highlight',
    'chapter_contents_image','chapter_contents_image_position',
    // An image comes from the block that holds it (retire-image-text-fields); stored values are kept, not converted.
    'contents_image','contents_image_position'];
  for(const p of schema.properties)if(retired.includes(p.key)){p.deprecated=true;p.retiredReason='Retired native Lecturer input; preserved for inspection, never evaluated by the new export.';}
  // Retire only the native tag links; keep the definition and authored values.
  for (const tag of schema.tags) {
    if (!tag.properties.includes('legacy_properties')) continue;
    tag.properties = tag.properties.filter(key => key !== 'legacy_properties');
    let retiredLink = schema.retiredAssociations.find(item => item.tag === tag.key);
    if (!retiredLink) schema.retiredAssociations.push(retiredLink = {tag:tag.key,properties:[]});
    if (!retiredLink.properties.includes('legacy_properties')) retiredLink.properties.push('legacy_properties');
  }
  schema.version = Math.max(schema.version, 11);
  const lists=['apps','plugins','plugins_add','plugins_remove','runtimes','runtimes_add','runtimes_remove'];
  for(const p of schema.properties)if(lists.includes(p.key)) {
    p.validation='json-artifact-list';
    p.ui.help='JSON array of exact Lecturer artifact IDs, for example ["revealjs"]. [] explicitly selects an empty list; clearing the property follows defaults. Add/remove lists modify that selection; removal wins conflicts with a diagnostic.';
  }
  schema.properties.find(p=>p.key==='default_slide_layout').export.target='presentation';
  schema.authoring.retiredInputPolicy={fields:retired,types:schema.tags.filter(t=>t.legacy).map(t=>t.key),unknown:'diagnose; never guess a legacy mapping',aliases:'historical metadata only; the migrated exporter does not evaluate text-property aliases',preservation:'no automatic value conversion, property deletion, tag deletion or graph cleanup'};
}
