import { financialTerms } from './financialTerms.js';
import { indexDestinations, searchDestinations } from './plannerSearch.js';

const tools = [
  ['help','Help','Choose Guided or Compact view, find a guide or adjust reading preferences.','beginner advanced help view instructions',['Beginner','Beginner view','Advanced','Advanced view','Guided','Guided view','Compact','Compact view','Help & view']],
  ['guide','Page guide','Read the steps for the current page.','help instructions'],
  ['numbers','Explain my numbers','Trace the figures in your current plan.','how calculated calculation breakdown explanation results open plan'],
  ['glossary','Financial glossary','Look up a financial term or abbreviation.','definitions dictionary meaning terminology'],
];
const index = indexDestinations([
  ...tools.map(([tool,title,description,keywords,formerNames])=>({id:'help-'+tool,tool,title,area:'Help',description,keywords,formerNames})),
  ...financialTerms.map(({term,aliases})=>({
    id:'term-'+term,tool:'glossary',term,title:term,area:'',description:'',keywords:aliases.join(' '),
  })),
]);

// Keep the original destination ranking for navigation. An explicit request
// for a definition puts the glossary first, without hiding matching pages.
export function withHelp(results,query) {
  const phrase=query.trim().replace(/^(?:(?:what (?:is|are)|define|meaning of|definition of)\s+(?:(?:an?|the)\s+)?)|(?:\s+(?:definition|meaning)|\s+mean\??)$/gi,'')
    .replace(/^what does\s+/i,'');
  if (phrase.length<2) return results;
  const additions=searchDestinations(index,phrase).results.slice(0,3).map(result=>result.term
    ? {...result,area:'Financial glossary',description:'See the definition, an example and related terms.'}
    : result);
  if (!additions.length) return results;
  return phrase!==query.trim() ? [...additions,...results] : [...results,...additions];
}
