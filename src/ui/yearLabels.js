import { PROJECTION_START_YEAR } from '../finance/engine.js';

// Prefer the ages from the actual projection. A plan or a dated row also
// supplies the calendar for milestones outside a displayed slice.
function agesAt(year,source) {
  if (!source || year==null || year==='' || !Number.isInteger(Number(year))) return [];
  const rows=Array.isArray(source)?source:source.yearlyData;
  const row=rows?.find(r=>r.year===Number(year)) ?? rows?.find(r=>r.age!=null || r.primaryAge!=null) ?? source;
  const couple=row.mode==='couple'?row.couple:null;
  const primary=couple?.primary ?? row;
  const start=row.year ?? couple?.shared?.projectionStartYear ?? row.projectionStartYear ?? PROJECTION_START_YEAR;
  const first=row.primaryAge ?? row.age ?? primary.currentAge;
  const second=row.spouseAge ?? couple?.spouse?.currentAge ?? row.spouseCurrentAge;
  if (!Number.isFinite(first) || !Number.isInteger(start)) return [];
  return [first,second].filter(Number.isFinite).map(age=>age+(Number(year)-start));
}

export function ageLabel(year,source) {
  const ages=agesAt(year,source);
  if(!ages.length || ages.some(age=>age<0)) return '';
  return (ages.length===1?'Age ':'Ages ')+ages.join(' / ');
}
export function yearLabel(year,source) {
  const age=ageLabel(year,source);
  return age ? year+', '+age.toLowerCase() : String(year ?? '—');
}
export function yearTick(year,source) {
  return yearLabel(year,source).replace(' / ','/');
}
// Writes the date in a detail such as "2040-07-25, Estate, $80,000 to cash" in words.
export const plainDetail=text=>text.replace(/\b(\d{4})-(\d\d)-(\d\d)\b/g,
  (_,year,month,day)=>new Date(+year,month-1,+day).toLocaleDateString('en-US',{dateStyle:'long'}));
export function yearInText(year,source) {
  const age=ageLabel(year,source);
  return age ? year+' ('+age.toLowerCase()+')' : String(year ?? '—');
}
export function yearSpan(from,to,source) {
  if(from===to) return yearLabel(from,source);
  const start=agesAt(from,source), end=agesAt(to,source);
  if(!start.length || start.length!==end.length || start.some(a=>a<0)) return from+'–'+to;
  return from+'–'+to+', ages '+start.map((age,i)=>age+'–'+end[i]).join(' / ');
}
