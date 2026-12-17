/** M1-02: minimal native bibliography records; not a reference-management app. */
export function extendSourceSchema(schema) {
  const record=[],contributor=[];
  const add=(key,label,type,owner,path,extra={})=>{
    const property={key,label,type,cardinality:'one',export:{target:'shared',path:`source.${path}`,legacy:[]},
      ui:{group:'Source records',order:40,inline:false,hideWhenEmpty:true,help:`${label} for a bibliographic record. This is separate from lecture authors and quotation attribution.`},...extra};
    schema.properties.push(property);owner.push(key);return property;
  };
  const text=(name,label)=>add(`source_${name}`,label,'default',record,name);
  add('source_type','Source type','default',record,'type',{choices:['article','book','chapter','proceedings','webpage','misc'].map(key=>({key,label:({proceedings:'Proceedings paper',webpage:'Web resource',misc:'Miscellaneous item'})[key]??key[0].toUpperCase()+key.slice(1)}))});
  text('citation_key','Citation key');text('original_title','Original title');text('translated_title','Translated title');
  for(const [part,min,max]of [['year',1,9999],['month',1,12],['day',1,31]])add(`source_issued_${part}`,`Issued ${part}`,'number',record,`issued.${part}`,{integer:true,min,max});
  add('source_accessed','Accessed date','date',record,'accessed');
  for(const [key,label]of [['container','Container title'],['publisher','Publisher'],['volume','Volume'],['issue','Issue'],['pages','Pages'],['edition','Edition'],['doi','DOI'],['isbn','ISBN']])text(key,label);
  add('source_url','Source URL','url',record,'url');
  add('contributor_role','Contributor role','default',contributor,'contributor.role',{choices:['author','editor'].map(key=>({key,label:key[0].toUpperCase()+key.slice(1)}))});
  for(const [key,label]of [['given','Given name'],['family','Family name'],['organization','Organization name']])add(`contributor_${key}`,label,'default',contributor,`contributor.${key}`);
  schema.tags.push({key:'source',name:'Source',parents:['node'],contexts:[],properties:record,description:'Bibliographic source with its native title and ordered Contributor children. No automatic web metadata acquisition.'},
    {key:'source-contributor',name:'Source.Contributor',parents:['node'],contexts:['source'],properties:contributor,description:'One ordered author or editor child of a Source. Use either family/given or a literal organization name.'});
}
