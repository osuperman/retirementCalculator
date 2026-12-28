// Search stays in memory. Only destination metadata and field labels are indexed.
const ignore = new Set('a an am and are at be can change check do does edit enter find for from get give go have how i if in is it list look me much my of on open or our plan please see set show the to update want what when where which will with would you your'.split(' '));
const roots = {
  cars:'car', vehicles:'car', vehicle:'car', automobiles:'car', automobile:'car',
  taxes:'tax', taxation:'tax', taxed:'tax', taxable:'taxable', distributions:'distribution',
  withdrawals:'withdrawal', withdraw:'withdrawal', withdrawing:'withdrawal', conversions:'conversion',
  convert:'conversion', converting:'conversion', accounts:'account', contributions:'contribution',
  contribute:'contribution', contributing:'contribution', expenses:'spending', expense:'spending',
  spend:'spending', budgets:'budget', investments:'investment', balances:'balance', benefits:'benefit',
  earnings:'earning', retirees:'retirement', retire:'retirement', retiring:'retirement', retired:'retirement',
  returns:'return', prices:'price', costs:'cost', savings:'saving', fees:'fee', plans:'plan',
  spouses:'spouse', goals:'goal', iras:'ira', loans:'loan', payments:'payment', claims:'claim',
  claiming:'claim', deductions:'deduction', penalties:'penalty', stocks:'stock', bonds:'bond',
  scenarios:'scenario', years:'year', strategies:'strategy', premiums:'premium', surcharges:'surcharge',
  inheritance:'inherited', inheritances:'inherited', inherit:'inherited', beneficiaries:'beneficiary', gifts:'gift', rates:'rate',
  projections:'projection', '401ks':'401k', '403bs':'403b', cuts:'cut', guardrail:'guardrails', markets:'market',
};
const terms = [
  [/\b(401|403)\s*\(?\s*([kb])\s*\)?/g,'$1$2 '],
  [/\b(?:ss|ssa|oasi)\b/g,'social security'],
  [/\b(required minimum distributions?|minimum required distributions?|rmds?)\b/g,'rmd'],
  [/\b(?:health savings? accounts?|hsas?)\b/g,'hsa'],
  [/\b(?:individual retirement (?:arrangements?|accounts?)|i r a)\b/g,'ira'],
  [/\b(?:modified adjusted gross income|magi)\b/g,'magi'],
  [/\b(?:cost of living (?:adjustments?|increases?)|colas?)\b/g,'cola'],
  [/\b(?:aca|obamacare|affordable care act|marketplace)\b/g,'marketplace'],
  [/\b(?:income related monthly adjustment amounts?|irmaa)\b/g,'irmaa'],
  [/\b(?:long term care|ltc)\b/g,'longtermcare'],
  [/\b(?:health care|healthcare|medical)\b/g,'healthcare'],
  [/\b(pre|post)(medicare|65)\b/g,'$1 $2'],
  [/\b(?:qualified charitable distributions?|qcds?)\b/g,'qcd'],
  [/\b(?:husband|wife|partner|spouse)\b/g,'spouse'],
  [/\b(?:paycheck|paychecks|wages?|salary)\b/g,'salary'],
  [/\b(?:monte carlo|market simulations?)\b/g,'simulation'],
];

export function words(value) {
  let str = value.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
    .replace(/['’]s\b/g,'').replace(/[^\p{L}\d()]+/gu,' ');
  for (const [pattern,replacement] of terms) str = str.replace(pattern,replacement);
  return str.replace(/[()]/g,' ').trim().split(/\s+/).filter(Boolean)
    .map(word=>Object.hasOwn(roots,word) ? roots[word] : word);
}

const withoutFillers = tokens => tokens.filter(t=>!ignore.has(t));
function match(tokens,word) {
  if (tokens.includes(word)) return 2;
  return word.length>=2 && tokens.some(t=>t.startsWith(word)) ? 1 : 0;
}

// Group field hits under their actual section so "Roth" does not return
// dozens of repeated links to the same form.
export function indexDestinations(catalog, labels = new Map()) {
  return catalog.map(item=>{
    const fields=item.anchor ? [] : (labels.get(item.section) || []).map(field=>({...field,tokens:words(field.label)}));
    const title=words(item.title), area=item.field ? [] : words(item.area);
    const context=words([item.description,item.keywords,item.alias,...(item.formerNames ?? [])].join(' '));
    return {item,title,area,context,fields,tokens:[...title,...area,...context,...fields.flatMap(f=>f.tokens)]};
  });
}

function rank(index,query) {
  const results=[];
  // Compare whole-word coverage before applying title and field bonuses.
  // Keep partial matches when the user is still typing a term.
  let candidates=index.filter(({tokens})=>query.every(q=>match(tokens,q)));
  for (const word of query) {
    const whole=candidates.filter(({tokens})=>tokens.includes(word));
    if (whole.length) candidates=whole;
  }
  for (const {item,title,area,context,fields,tokens} of candidates) {
    const matches=part=>query.every(q=>match(part,q)===match(tokens,q));
    const titleHit=matches(title);
    const hits=fields.filter(f=>matches(f.tokens));
    const exactField=hits.find(f=>withoutFillers(f.tokens).join(' ')===query.join(' '));
    const field=item.field || exactField || (hits.length===1 && !titleHit ? hits[0] : null);
    const exactTitle=query.join(' ')===withoutFillers(title).join(' ');
    const aliasHit=item.alias && query.join(' ')===withoutFillers(words(item.alias)).join(' ');
    const score=(exactTitle || aliasHit?120:0)
      +(titleHit?40:0)+(exactField?45:hits.length?20:0)
      +query.reduce((n,q)=>n+Math.max(match(title,q)*10,match(area,q)*4,match(context,q)*3,match(tokens,q)*2),0);
    results.push({...item,score,field,labels:hits.map(f=>f.label)});
  }
  return results.sort((a,b)=>b.score-a.score);
}

// Permit a single mistyped, missing or transposed letter for longer words.
// Corrections are offered for confirmation and never silently navigate.
function near(a,b) {
  if (Math.abs(a.length-b.length)>1) return false;
  if (a.length>b.length) return near(b,a);
  let i=0;
  while (i<a.length && a[i]===b[i]) i++;
  if (a.length<b.length) return a.slice(i)===b.slice(i+1);
  return a.slice(i+1)===b.slice(i+1) ||
    (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2));
}

export function searchDestinations(index,text) {
  const raw=words(text);
  if (!raw.length) return {results:[]};
  const filtered=withoutFillers(raw);
  const query=[...new Set(filtered.length ? filtered : raw)];
  const results=rank(index,query);
  if (results.length) return {results};
  const dictionary=new Set(index.flatMap(entry=>entry.tokens));
  for (const word of query) {
    if (word.length<4 || dictionary.has(word)) continue;
    for (const alternative of dictionary) {
      if (alternative.length<4 || !near(word,alternative)) continue;
      const corrected=query.map(q=>q===word?alternative:q);
      if (rank(index,corrected).length) return {results,suggestion:corrected.join(' ')};
    }
  }
  return {results};
}
