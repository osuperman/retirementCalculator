import {
  adjustedSocialSecurityBenefit, effectiveSsClaimAge, fmtPct, fullRetirementAgeForBirthYear,
  getDisplayInputs, isShortfallYear,
} from '../finance/engine.js';
import { benefitClaimAge } from '../finance/policy.js';
import { costRows } from './costModel.js';
import { marketStatus } from './marketStatus.js';
import { rateLabel } from './useSpendingSearch.js';

export const topics = {
  savings:'Savings balance', cash:'Spending and unpaid bills', rate:'First-year withdrawal rate',
  tax:'Taxes', health:'Healthcare', social:'Social Security', roth:'Roth conversions', market:'Market test',
};
const pageTopics = {
  years:'cash', budget:'cash', lifestyle:'cash', decisions:'cash', guardrails:'cash',
  taxReport:'tax', healthReport:'health', roth:'roth', risk:'market',
};
export function defaultTopic(tab) {
  return pageTopics[tab] ?? 'savings';
}

export function milestones(results) {
  const {yearlyData:rows,summary} = results;
  return {
    retirement:rows.find(r=>r.phase!=='accumulation')?.year,
    gap:rows.find(r=>isShortfallYear(r,summary))?.year,
    final:rows.at(-1)?.year,
    conversion:rows.find(r=>r.conversion>0)?.year,
    social:rows.find(r=>r.ss>0)?.year,
  };
}

export function preferredYear(results,topic,initialYear) {
  const dates=milestones(results);
  if (topic!=='rate' && results.yearlyData.some(r=>r.year===initialYear)) return initialYear;
  const first={social:dates.social,roth:dates.conversion,cash:dates.gap}[topic];
  return first ?? dates.retirement ?? dates.final;
}

const currency = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const money = n=>Number.isFinite(n) ? currency.format(Math.round(n)||0) : 'Unavailable';
const link = (label,tab,page)=>({label,route:{tab,page}});

function market(result,flexible) {
  const action=link('Open market tests','risk');
  const status=marketStatus({result,flexible});
  if (status!=='ready') return {
    label:'Savings lasted through the plan',value:'Unavailable',action,
    note:'Run a market test for the current plan to see how often savings covered the bills.',
    steps:[],
  };
  const range=flexible?result.flexible:result.fixed;
  const funded=Math.round(result.numSims*range.lower);
  const unresolved=result.invalidRunCount;
  return {
    label:flexible?'Bills covered with spending cuts allowed':'Bills covered without spending cuts',
    value:rateLabel(range), action,
    steps:[
      ['Simulated markets',result.numSims],
      ['Covered every year',funded],
      ['Had a shortfall',result.numSims-funded-unresolved],
      ['Unfinished tests',unresolved],
    ],
    note:unresolved
      ? 'The low end counts only tests where we know every bill was covered. The high end assumes every unfinished test also covered all bills. We don’t know how those tests would have turned out.'
      : 'We divide the number of tests that covered every bill by the total number of tests. This tells you how the plan did in these simulated markets. Your actual returns may differ.',
    detail:result.isEstimate?'Some inputs are estimates or some tests are incomplete.':'',
  };
}

// Read the solved year. Conversions, payroll deductions, premiums and debt are
// already reflected in these rows, so never deduct them again.
export function explainNumbers({inputs,results,real,mcResults},topic,selectedYear) {
  const {yearlyData:rows,summary}=results;
  if (!rows.length || !summary.calculationValid || summary.blocked) return {
    label:'Projection unavailable',value:'Check plan details',steps:[],
    note:'Check the financial notes in Summary before relying on these results.',
    action:link('Check plan details','history'),
  };
  const plan=getDisplayInputs(inputs);
  if (topic==='market') return market(mcResults,plan.flexibleSpending!==false);
  const year=preferredYear(results,topic,selectedYear);
  const i=rows.findIndex(r=>r.year===year);
  const row=rows[i];
  const start=rows[0].year;
  const factor=real?1+plan.inflation:1;
  const flow=n=>money((n??0)/factor**i);
  const closing=n=>money((n??0)/factor**(i+1));
  const cost=costRows(rows,plan.inflation,real)[i];
  const couple=inputs.mode==='couple';
  switch (topic) {
    case 'rate': {
      const opening=summary.openingRetirementBalance;
      const known=opening>0 && cost.retired;
      return {
        year,label:'First-year withdrawal rate',value:known?fmtPct(summary.year1WithdrawalRate):'Unavailable',
        steps:cost.retired ? [
          ['Taken from savings in '+year,flow(row.grossWithdrawal)],
          ['Savings at the start of '+year,flow(opening)],
        ]:[],
        note:known?'We divide what you’d withdraw by your savings at the start of the year and multiply by 100. Withdrawals include money for taxes. Your first year of retirement may cover only part of the year.'
          :'We can show a withdrawal rate only if you start the retirement year with some savings.',
        action:link('Review retirement dates','settings','basics'),yearTab:'accounts',
      };
    }
    case 'cash': {
      const income=row.wages+row.partTime+row.pension+row.ss;
      const saved=(row.surplusToTaxable||0)+(row.surplusToCash||0);
      return {
        year,label:'Spending and taxes to fund',value:flow(row.spending+row.tax),
        steps:[
          ['Spending including scheduled bills',flow(row.spending)],
          [cost.retired?'Income taxes and penalties':'Tax beyond salary tax',flow(row.tax)],
          ['Pay, pension and Social Security available',flow(income)],
          ['Taken from savings',flow(row.grossWithdrawal)],
          ...(saved>0?[['Extra money saved',flow(saved)]]:[]),
          ['Unpaid bills',flow(row.unmetCashFlow)],
        ],
        note:'Add spending and taxes. The plan uses available income and then savings. Required withdrawals can leave extra money to save.'+
          (cost.retired?'':' Pay shown here already deducts the estimated tax on salary.'),
        detail:isShortfallYear(row,summary)?'You could come up short this year. Open the yearly details to see which accounts were available to pay your bills.':'',
        action:link('Review spending','settings','spending'),yearTab:'summary',
      };
    }
    case 'tax': return {
      year,label:'Income and payroll taxes',value:money(cost.combinedTax),
      steps:[
        ['Income tax including penalties',money(cost.tax)],
        ['Payroll tax',money(cost.payroll)],
        ...(cost.retired?[
          ['Federal tax on ordinary income',money(cost.ordinary)],
          ['Federal tax on gains',money(cost.gains)],
          ['Additional investment tax',money(cost.investment)],
          ['State tax',money(cost.state)],['Penalties',money(cost.penalties)],
        ]:[['Salary tax already included',flow(row.salaryIncomeTax)]]),
      ],
      note:'Add the first two amounts to get the total. The other lines are already part of income tax. We work out taxes and withdrawals together because taking money from an account can affect your taxable income.',
      action:link('Review tax settings','settings','taxes'),yearTab:'taxes',
    };
    case 'health': return {
      year,label:'Medical and long-term care costs',value:money(cost.combinedCare),
      steps:[
        ['Medical costs after adjustments',money(cost.medical)],['Long-term care',money(cost.care)],
        ['Medicare surcharge included',money(cost.surcharge)],['Marketplace help already deducted',money(cost.subsidy)],
        ['Paid with eligible health savings',money(cost.qualified)],
      ],
      note:'Add the first two amounts. The health savings account helps pay the bill, so spending that money does not reduce the price of care.'+
        (cost.retired?'':' This working year has no separate retirement premium estimate. Check your working budget for medical expenses.'),
      action:link('Review healthcare costs','settings','spending'),yearTab:'summary',
    };
    case 'social': {
      const people=couple?[inputs.couple.primary,inputs.couple.spouse]:[inputs];
      const annualChange=plan.ssCola ?? Math.max(plan.inflation,0);
      const steps=people.flatMap((p,index)=>{
        const owner=index?'spouse':'primary';
        const prefix=couple?(index?'Spouse · ':'Primary · '):'';
        const fra=fullRetirementAgeForBirthYear(start-p.currentAge);
        const adjusted=adjustedSocialSecurityBenefit(p.ssIncome,benefitClaimAge(p),fra);
        return [
          [prefix+'Annual benefit entered at full retirement age',money(p.ssIncome)],
          [prefix+'Own annual benefit at age '+effectiveSsClaimAge(p.ssAge),money(adjusted)],
          [prefix+'Paid in '+year,flow(couple?row.ownerDetails[owner].ss:row.ss)],
        ];
      });
      return {
        year,label:'Social Security paid',value:flow(row.ss),
        steps:[...steps,['Benefits included in taxable income',money(cost.taxableBenefits)]],
        note:'The first two amounts for each person are in today’s dollars. Your benefit depends on the age and month you start collecting it.'+
          (i ? ' It applies a '+fmtPct(annualChange)+' annual change from '+start+' to '+year+'.' : '')+
          ' The amount paid also reflects months covered, any benefit cuts and any withholding for work.'+
          (couple?' Payments can include spousal or survivor benefits.':''),
        detail:'Taxable benefits are the part of your payment that counts as taxable income. They’re already included in the amount you receive.',
        action:link('Review income and starting age','settings','income'),yearTab:'taxes',
      };
    }
    case 'roth': {
      const opening=rows[i-1]?.roth ?? (couple?[inputs.couple.primary,inputs.couple.spouse]:[inputs])
        .reduce((sum,p)=>sum+p.balanceRoth+(p.balanceRoth401k||0),0);
      return {
        year,label:'Moved into Roth accounts in '+year,value:flow(row.conversion),
        steps:[
          ['Opening Roth savings',flow(opening)],
          ...(couple?[
            ['Primary conversion',flow(row.ownerDetails.primary.conversion)],
            ['Spouse conversion',flow(row.ownerDetails.spouse.conversion)],
          ]:[['Conversion into Roth',flow(row.conversion)]]),
          ['Withdrawn from Roth',flow(row.fromRoth)],['Closing Roth savings',closing(row.roth)],
        ],
        note:'A conversion moves savings into a Roth account, so the money isn’t available to pay bills as part of the transfer. Your year-end balance also reflects investment returns, contributions and changes in ownership.',
        detail:'Your conversions add up to '+money(summary.totalConverted)+' in future dollars for the whole plan. To see how conversions affect taxes, compare your plan with and without them in Roth explorer.',
        action:link('Compare conversions','roth'),yearTab:'accounts',
      };
    }
    default: return {
      year,label:'Savings at the end of '+year,value:closing(row.total),
      steps:[
        ['Cash',closing(row.cash)],['Brokerage',closing(row.taxable)],
        ['Pre-tax workplace plans',closing(row.k401)],['Traditional retirement accounts',closing(row.tradIra)],
        ['Roth including workplace accounts',closing(row.roth)],['Health savings accounts',closing(row.hsa)],
        ...(row.inherited?[['Inherited savings',closing(row.inherited)]]:[]),
        ['Less remaining credit card debt',closing(row.debtBalance)],
      ],
      note:'Add the year-end balances and subtract any remaining credit card debt. The balances reflect investment returns and money added or taken out. Property equity and separate installment loans are outside this total.',
      detail:real?'To show what that money could buy at today’s prices, we adjust for inflation through the end of this year.':'',
      action:link('Review starting accounts','accounts'),yearTab:'accounts',
    };
  }
}
