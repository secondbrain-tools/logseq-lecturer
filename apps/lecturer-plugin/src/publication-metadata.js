/** Pure export helper. Call with one shared generation timestamp per export job.
 * This does not write today's date into the graph or patch an external exporter.
 */
export function isoDate(value) {
  const input=String(value??'');
  const m=/^(\d{4})-?(\d{2})-?(\d{2})$/.exec(input);
  if(!m)throw new Error('Enter a date as YYYY-MM-DD.');
  const [y,mo,d]=m.slice(1).map(Number), dt=new Date(Date.UTC(y,mo-1,d));
  if(y<1000||dt.getUTCFullYear()!==y||dt.getUTCMonth()!==mo-1||dt.getUTCDate()!==d)throw new Error('Invalid calendar date.');
  return `${m[1]}-${m[2]}-${m[3]}`;
}
export function resolvedDateMode(values) {
  if(values.date_mode != null && values.date_mode!=='')return values.date_mode;
  if(typeof values.date_label==='string'&&values.date_label.trim())return 'custom';
  if(values.publication_date)return 'fixed';
  return 'generation';
}
export function generationDay(instant,timeZone) {
  const date=instant instanceof Date ? instant : new Date(instant);
  if(!Number.isFinite(date.getTime()))throw new Error('A valid generation timestamp is required.');
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
  const part=t=>parts.find(p=>p.type===t).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export function resolveDateLabel(values,{generatedAt,timeZone='UTC'}={}) {
  const mode=resolvedDateMode(values);
  if(mode==='none')return '';
  if(mode==='custom')return String(values.date_label??'');
  if(mode==='fixed')return isoDate(values.publication_date);
  if(mode==='generation') {
    if(generatedAt==null)throw new Error('Generation date requires an explicit export timestamp.');
    return generationDay(generatedAt,timeZone);
  }
  throw new Error(`Unsupported date source: ${mode}`);
}
