import { computeShortfallInfo, getDisplayInputs, simulatePlan } from '../finance/engine.js';
import { inputError } from '../finance/inputValidation.js';
import { yearInText, yearLabel } from './yearLabels.js';

// Examples for exploration only. Each control sets the engine's own input
// rather than adding a second cost or stacking another reduction.
export function stressOptions(inputs) {
  const display = getDisplayInputs(inputs);
  const start = display.projectionStartYear;
  const end = start + display.planThroughAge - display.currentAge;
  const retirement = Math.max(start, start + display.retirementAge - display.currentAge);
  const cap = inputs.mode === 'couple'
    ? Math.max(inputs.couple.primary.planThroughAge, inputs.couple.spouse.planThroughAge)
    : display.planThroughAge;
  const rate = (field,label,value,min=0,max=100) => ({field,label,value,min,max,percent:true});
  const year = (field,label,value) => ({field,label,value:Math.min(value,end),min:start,max:end});
  const amount = (field,label) => ({field,label,value:'',money:true,min:1,max:1e12});
  return [
    {id:'crash',name:'Market decline', note:'Replaces the investment return before fees for ' + yearLabel(retirement,inputs) + '. Random market tests use their own returns.',fields:[
      rate('retirementShockRate','First retirement year return (%)',-30,-100,0),
    ]},
    {id:'returns',name:'Weak markets',note:'Applies throughout retirement, except for a separate first-year decline.',fields:[
      rate('postReturn','Annual return (%)',2,-100),
    ]},
    {id:'prices',name:'High inflation',note:'Linked cost and benefit increases follow this rate.',fields:[
      rate('inflation','General inflation (%)',5),
    ]},
    {id:'health',name:'Healthcare inflation',note:'Use this rate for how quickly healthcare costs rise throughout your plan.',fields:[
      rate('healthInflation','Annual increase (%)',8),
    ]},
    {id:'benefits',name:'Social Security cut',note:'Replaces any existing benefit cut from the specified year.',fields:[
      rate('ssReductionRate','Benefit cut (%)',20),
      year('ssReductionYear','First year',Math.max(start,2035)),
    ]},
    {id:'care',name:'Long-term care',note:'Replaces existing care costs. Uses today’s prices, adjusted for inflation.',fields:[
      amount('careCost','Annual care ($)'),
      year('careYear','First year',Math.max(start,start+85-display.currentAge)),
      {field:'careYears',label:'Years of care',value:3,min:1,max:99},
    ]},
    {id:'expense',name:'Unexpected expense',note:'Replaces the one-time expense with a January bill in future dollars.',fields:[
      amount('expenseAmount','One-time cost ($)'),
      year('expenseYear','Year of bill',retirement+1),
    ]},
    {id:'life',name:'Longer retirement',note:'Add years to each person’s plan. Any dates of death you entered stay in effect.', fields:[
      {field:'extension',label:'Additional years',value:Math.min(10,125-cap),min:1,max:125-cap},
    ],disabled:cap >= 125},
  ];
}

function adjustPlan(inputs, fields, extra=0) {
  if (inputs.mode !== 'couple') return {...inputs,...fields,planThroughAge:inputs.planThroughAge+extra};
  const {primary,spouse,shared} = inputs.couple;
  const extend = person => extra ? {...person,planThroughAge:person.planThroughAge+extra} : person;
  return {...inputs,couple:{...inputs.couple,primary:extend(primary),spouse:extend(spouse),shared:{...shared,...fields}}};
}

export function clearShock(inputs) {
  const next = adjustPlan(inputs,{});
  const shared = next.mode === 'couple' ? next.couple.shared : next;
  delete shared.retirementShockRate;
  return next;
}

export function stressedPlan(inputs, selected, values={}) {
  const changes = {};
  let extra = 0;
  for (const option of stressOptions(inputs)) {
    if (!selected.includes(option.id)) continue;
    for (const {field,label,value,min,max,percent} of option.fields) {
      const entered = values[field] ?? value;
      const amount = Number(entered);
      if (entered === '' || !Number.isFinite(amount) || amount < min || amount > max || (!percent && !Number.isInteger(amount))) {
        throw Error('Check ' + label + '. Enter ' + min + ' to ' + max + '.');
      }
      if (field === 'extension') extra = amount;
      else changes[field] = percent ? amount/100 : amount;
    }
    if (option.id === 'expense') changes.expenseMonth = 1;
  }
  const next = adjustPlan(inputs,changes,extra);
  const error = inputError(next);
  if (error) throw Error(error);
  return next;
}

export function stressTrial(inputs, selected, values) {
  const plan = stressedPlan(inputs,selected,values);
  const results = simulatePlan(plan);
  if (!results.summary.calculationValid || !results.yearlyData.length) {
    throw Error(results.summary.blockers?.[0]?.message || 'We couldn’t finish this test. Check the settings you chose and try again.');
  }
  return {plan,results};
}

// Compare the whole path, since two plans can both end at zero after
// different shortfalls. Use projected benefits, including the other person’s
// and any survivor benefit, rather than assuming an amount starts immediately.
export function stressEffect(before, after, firstCutYear) {
  const rows=before.yearlyData;
  const changed=rows.length!==after.yearlyData.length || after.yearlyData.some((row,i)=>
    row.year!==rows[i].year || ['total','unmetCashFlow','ss'].some(key=>
      Math.abs((row[key] ?? 0)-(rows[i][key] ?? 0))>=0.005));
  const benefitYear=firstCutYear==null ? undefined
    : after.yearlyData.find((row,i)=>row.year>=firstCutYear && (row.ss>0 || rows[i]?.ss>0))?.year;
  return {changed,benefitYear};
}

export function stressNotice(id,inputs,firstCutYear,effects) {
  if (!effects.length || effects.some(effect=>!effect)) return null;
  if (id==='benefits' && !effects.some(effect=>effect.benefitYear)) {
    return {
      title:'No Social Security payments to reduce',
      detail:getDisplayInputs(inputs).ssIncome>0
        ? 'Your projection includes no Social Security payments from '+yearInText(firstCutYear,inputs)+' through the end of your plan. Check your claiming dates and the first year of the cut.'
        : 'Your plan has no Social Security income. Enter a benefit estimate in Income to see how a cut could affect your plan.',
      income:true,
    };
  }
  if (effects.some(effect=>effect.changed)) return null;
  return {
    title:'No change in projected balances or shortfalls',
    detail:'These assumptions leave the same year-end balances and shortfalls in every year.'+
      (['crash','returns'].includes(id) ? ' Cash earns its own interest rate.' : ''),
  };
}

export function stressFigures(results,inputs,real) {
  const {yearlyData:rows} = results;
  const start = rows[0].year;
  const last = rows.at(-1);
  const growth = real ? 1 + getDisplayInputs(inputs).inflation : 1;
  const gap = computeShortfallInfo(results);
  return {
    end:last.year,
    total:last.total / growth ** (last.year-start+1),
    unpaid:rows.reduce((sum,row) => sum+(row.unmetCashFlow || 0) / growth ** (row.year-start),0),
    firstGap:gap.firstShortfallYear,
  };
}
