/** Presentation metadata only. Native schema identities and export semantics stay owned by schema. */
export const RIBBON_TABS=[['tag',''],['slide','Slide'],['layout','Layout'],['appearance','Design'],['table','Table'],['image','Image'],['video','Video'],['code','Code'],['diagram','Diagram'],['behavior','Animation'],['document','Document'],['contents','Contents'],['sources','Sources'],['theme','Theme'],['composition','Composition'],['publication','Publication details'],['identifiers','Identifiers'],['connection','Connection'],['more','More']].map(([key,label])=>({key,label}));
export const RIBBON_GROUPS={Animation:'behavior',Sequence:'behavior',Code:'code',Diagram:'diagram',Sources:'sources',Theme:'theme','Design defaults':'appearance',Composition:'composition','Legacy visibility':'more',Document:'document',Contents:'contents'};
/** Group order inside a task tab; unlisted groups keep their field order after these. */
export const RIBBON_GROUP_ORDER={slide:['Layout','Show','Align'],layout:['Layout','Align'],appearance:['View and tone','Background and frame','Block surface','Text','Spacing'],image:['Size','Align','Effects','Caption'],video:['Size','Align','Effects','Playback','Caption'],diagram:['Size','Align','Effects','Layers','Caption'],more:['Contents','Sources','Text','Page flow','Caption','Additional settings'],
  tag:['Outputs','Structure','Date','Title page','Tab','Page','Display','Session'],sources:['Bibliography','Citations','Scope']};
/** Row arrangement per tab: each row lists its groups in order; `column` names groups that stand
 * as one column beside the rows. A key `publication:<tab>` applies to Publications and
 * DesignProfiles. Groups that a row does not list follow in rows of their own. */
export const RIBBON_ROWS={
  slide:{rows:[['Layout'],['Show']],column:['Align']},
  layout:{rows:[['Layout']],column:['Align']},
  appearance:{rows:[['View and tone'],['Background and frame','Block surface'],['Text','Spacing']]},
  more:{rows:[['Contents','Sources','Text'],['Page flow'],['Caption']]},
  'publication:tag':{rows:[['Outputs','Structure','Date'],['Title page']]},
  'publication:appearance':{rows:[['Design profile','Text','Transition'],['Default content','View and tone'],['Default layout','Slides']]}
};
export const RIBBON_ACTIONS=[];
export const SOURCE_PUBLICATION=['source_container','source_publisher','source_volume','source_issue','source_pages','source_edition'];
export const SOURCE_IDENTIFIERS=['source_doi','source_isbn','source_url','source_accessed'];
export const VISIBILITY_LABELS={show:'Always',presentation:'Presentation only',document:'Document only',hidden:'Hidden'};
export const SLIDE_ELEMENT_LABELS={hide_title:'Title',hide_header:'Chapter header',hide_footer:'Footer',hide_chrome:'Decoration'};
