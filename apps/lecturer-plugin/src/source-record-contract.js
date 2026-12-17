/** M1-02 draft oracle: canonical decoded records, no live graph writes. */
import {UUID_RE} from './model.js';
export const SOURCE_REQUIRED={article:['title','issued.year','container'],book:['title','issued.year','publisher'],chapter:['title','issued.year','container'],proceedings:['title','issued.year','container'],webpage:['title','url'],misc:['title']};
export function sourceRecordContract(schema) {
  return {version:1,status:'frozen',task:'M1-02',freeze:'M1-07',exportIntegration:'qualified',schemaVersion:schema.version,
    sourceTag:schema.tags.find(t=>t.key==='source'),contributorTag:schema.tags.find(t=>t.key==='source-contributor'),
    fields:schema.properties.filter(p=>p.export?.path.startsWith('source.')).map(p=>({key:p.key,apiKey:p.apiKey,type:p.type,cardinality:p.cardinality,path:p.export.path.slice(7),min:p.min??null,max:p.max??null,integer:Boolean(p.integer),choices:p.choices??[]})),
    title:{nativeAttribute:'block/title',required:true,originalAndTranslated:'separate optional fields; never replace the cited title automatically'},
    identity:['native graph UUID','native source UUID'],citationKey:{explicit:'ASCII letter followed by letters/digits/_/-; case-sensitive; unique per publication registry',derived:'src_ plus full lowercase source UUID without hyphens',collision:'SOURCE_KEY_COLLISION including authored/derived collisions; never add a counter or use titles',graphBoundary:'one graph per source registry; cross-graph records fail SOURCE_GRAPH_MISMATCH'},
    contributors:{nativeRelation:'direct children with Source.Contributor tag, ordered by native host child order',roles:['author','editor'],names:'family with optional given OR literal organization, never both',missing:'SOURCE_ANONYMOUS warning; title-based anonymous formatting, never invent a person',unknownChildren:'ordinary note children are not contributors; fields without the Contributor tag do not create contributors'},
    dates:{issued:'year, optional month, optional day; month requires year, day requires month; calendar validation; preserve precision',accessed:'optional native Date/journal reference decoded by journal-day, never by display title',missing:'do not substitute generation date'},
    requiredByType:SOURCE_REQUIRED,unknownType:'SOURCE_TYPE_UNKNOWN',unknownFields:'SOURCE_FIELD_UNKNOWN at the canonical oracle; unrelated native properties are ignored by the declared-field adapter',
    diagnostics:['SOURCE_IDENTITY','SOURCE_GRAPH_MISMATCH','SOURCE_KEY_INVALID','SOURCE_KEY_COLLISION','SOURCE_TYPE_UNKNOWN','SOURCE_METADATA_REQUIRED','SOURCE_DATE_INVALID','SOURCE_CONTRIBUTOR_INVALID','SOURCE_DOI_INVALID','SOURCE_URL_INVALID','SOURCE_ANONYMOUS'],
    relations:{citation:'native UUID node reference to Source; repeated references preserve one source identity/marker',ordinaryWebLink:'not a source record',publicationAuthor:'separate metadata.author',quoteAttribution:'separate quote.attribution',sourceContributors:'ordered source children only'},
    styles:{requiredFields:'requiredByType applies to every supported style; style-specific missing optional fields remain absent',supportedCandidates:['ieee','apa','mla','harvard','chicago-author-date'],qualification:'formatting, marker stability and cumulative lists remain M0-05/M9 proofs'},vectors:SOURCE_VECTORS};
}
function fail(code,detail=''){throw new Error(`${code}${detail?': '+detail:''}`);}
function pathValue(record,path){return path.split('.').reduce((v,k)=>v?.[k],record);}
function dateParts(value) {
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['year','month','day'].includes(k)))fail('SOURCE_DATE_INVALID');
  if(Object.keys(value).length===0)return undefined;
  const {year,month,day}=value;
  if(!Number.isInteger(year)||year<1||year>9999||month!=null&&(!Number.isInteger(month)||month<1||month>12)||day!=null&&(!Number.isInteger(day)||day<1||day>31||month==null))fail('SOURCE_DATE_INVALID');
  const iso=`${String(year).padStart(4,'0')}-${String(month??1).padStart(2,'0')}-${String(day??1).padStart(2,'0')}`;
  if(new Date(iso+'T00:00:00Z').toISOString().slice(0,10)!==iso)fail('SOURCE_DATE_INVALID');
  return {year,...(month!=null?{month}:{}),...(day!=null?{day}:{})};
}
export function normalizeSourceRecord(input,graphUuid) {
  if(!UUID_RE.test(graphUuid)||!UUID_RE.test(input?.uuid??''))fail('SOURCE_IDENTITY');
  if(input.graphUuid!==graphUuid)fail('SOURCE_GRAPH_MISMATCH');
  const allowed=['uuid','graphUuid','title','type','citation_key','issued','accessed','contributors','original_title','translated_title','container','publisher','volume','issue','pages','edition','doi','isbn','url'];
  if(Object.keys(input).some(k=>!allowed.includes(k)))fail('SOURCE_FIELD_UNKNOWN');
  const result=structuredClone(input),warnings=[];
  if(!Object.hasOwn(SOURCE_REQUIRED,result.type))fail('SOURCE_TYPE_UNKNOWN');
  for(const key of ['title','citation_key','original_title','translated_title','container','publisher','volume','issue','pages','edition','doi','isbn','url'])if(result[key]!=null){if(typeof result[key]!=='string')fail('SOURCE_METADATA_REQUIRED',key);result[key]=result[key].trim();}
  for(const path of SOURCE_REQUIRED[result.type])if(pathValue(result,path)==null||pathValue(result,path)==='')fail('SOURCE_METADATA_REQUIRED',path);
  if(result.issued!=null){const issued=dateParts(result.issued);if(issued)result.issued=issued;else delete result.issued;}
  if(result.accessed!=null){if(typeof result.accessed!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(result.accessed))fail('SOURCE_DATE_INVALID');const [year,month,day]=result.accessed.split('-').map(Number);dateParts({year,month,day});}
  const contributors=result.contributors??[];
  if(!Array.isArray(contributors))fail('SOURCE_CONTRIBUTOR_INVALID');
  const seen=new Set();
  result.contributors=contributors.map(c=>{
    if(!c||!UUID_RE.test(c.uuid??'')||seen.has(c.uuid)||!['author','editor'].includes(c.role)||Object.keys(c).some(k=>!['uuid','role','given','family','organization'].includes(k)))fail('SOURCE_CONTRIBUTOR_INVALID');
    seen.add(c.uuid);const out={uuid:c.uuid,role:c.role};
    for(const key of ['given','family','organization'])if(c[key]!=null){if(typeof c[key]!=='string')fail('SOURCE_CONTRIBUTOR_INVALID');if(c[key].trim())out[key]=c[key].trim();}
    if(out.organization?Boolean(out.given||out.family):!out.family)fail('SOURCE_CONTRIBUTOR_INVALID');return out;
  });
  result.authors=result.contributors.filter(c=>c.role==='author');result.editors=result.contributors.filter(c=>c.role==='editor');
  if(!result.authors.length)warnings.push('SOURCE_ANONYMOUS');
  if(result.url){let url;try{url=new URL(result.url);}catch{fail('SOURCE_URL_INVALID');}if(!['http:','https:'].includes(url.protocol))fail('SOURCE_URL_INVALID');}
  if(result.doi&&!/^10\.\d{4,9}\/\S+$/i.test(result.doi))fail('SOURCE_DOI_INVALID');
  if(result.citation_key!=null&&!/^[A-Za-z][A-Za-z0-9_-]*$/.test(result.citation_key))fail('SOURCE_KEY_INVALID');
  result.citationKey=result.citation_key??`src_${result.uuid.toLowerCase().replaceAll('-','')}`;
  result.identity={graphUuid,sourceUuid:result.uuid.toLowerCase()};result.warnings=warnings;return result;
}
export function normalizeSourceRegistry(records,graphUuid) {
  const byKey=new Map(),byUuid=new Map();
  for(const input of records) {
    const record=normalizeSourceRecord(input,graphUuid),previous=byKey.get(record.citationKey);
    if(previous&&previous.identity.sourceUuid!==record.identity.sourceUuid)fail('SOURCE_KEY_COLLISION',`${record.citationKey}: ${previous.uuid}, ${record.uuid}`);
    if(byUuid.has(record.identity.sourceUuid)&&JSON.stringify(byUuid.get(record.identity.sourceUuid))!==JSON.stringify(record))fail('SOURCE_IDENTITY','inconsistent repeated source');
    byKey.set(record.citationKey,record);byUuid.set(record.identity.sourceUuid,record);
  }
  return [...byUuid.values()];
}
const graphUuid='00000000-0000-0000-0000-000000000001',uuid='00000000-0000-0000-0000-000000000002';
export const SOURCE_VECTORS=[
  {name:'partial date retained',input:{graphUuid,uuid,title:'Book',type:'book',publisher:'Press',issued:{year:2024,month:3}},expectedIssued:{year:2024,month:3}},
  {name:'missing required metadata',input:{graphUuid,uuid,title:'Article',type:'article'},error:'SOURCE_METADATA_REQUIRED'},
  {name:'invalid calendar date',input:{graphUuid,uuid,title:'Web',type:'webpage',url:'https://example.org',issued:{year:2025,month:2,day:29}},error:'SOURCE_DATE_INVALID'},
  {name:'day without month',input:{graphUuid,uuid,title:'Misc',type:'misc',issued:{year:2024,day:2}},error:'SOURCE_DATE_INVALID'},
  {name:'given alone is not organization',input:{graphUuid,uuid,title:'Misc',type:'misc',contributors:[{uuid:'00000000-0000-0000-0000-000000000003',role:'author',given:'Unknown'}]},error:'SOURCE_CONTRIBUTOR_INVALID'},
  {name:'web link needs explicit source metadata',input:{graphUuid,uuid,title:'Web',type:'webpage'},error:'SOURCE_METADATA_REQUIRED'}
];
