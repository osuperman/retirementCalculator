import {useState} from 'react';
import {CalendarDays, ArrowRight, Flag, Cross, FileText} from 'lucide-react';
import {fmtMoneyFull as money, effectiveSsClaimAge, getDisplayInputs} from '../finance/engine.js';
import {yearLabel,yearInText,yearSpan} from './yearLabels.js';
import {ownersFor,scheduleYears} from './rothAnalysis.js';
import {editableRothAmounts} from './rothAmounts.js';
import {editAccountsTitle} from './accountSections.js';

function Milestones({person,inputs,owner,start}) {
  const at=age=>start+age-person.currentAge;
  const dates=[
    [Math.max(start,at(person.retirementAge)),person.currentAge>person.retirementAge?'Already retired':'Retirement',Flag],
    [person.medicareStartYear ?? at(65),'Medicare starts',Cross],
    ...(person.ssIncome>0 ? [[at(effectiveSsClaimAge(person.ssAge)),'Social Security starts',FileText]]:[]),
  ].filter(([year])=>year<= (person.deathYear ?? Infinity)).sort(([a],[b])=>a-b);
  return <div className="rx-timeline">
    {owner!=='individual' && <h4>{person.name || (owner==='primary'?'Primary':'Spouse')}</h4>}
    <ol>{dates.map(date=>{
      const [year,label,Icon]=date;
      return <li key={label}>
        <span><Icon size={23} aria-hidden="true"/></span><strong>{label}</strong>{yearLabel(year,inputs)}
      </li>;
    })}</ol>
  </div>;
}

export function RothStart({inputs,results,onCompare,onEdit,onCurrent,onPage,ready,real}) {
  const [manual,setManual]=useState(false);
  const owners=ownersFor(inputs);
  const display=getDisplayInputs(inputs);
  const start=display.projectionStartYear;
  const years=scheduleYears(inputs);
  const amounts=editableRothAmounts(inputs);
  const person=owner=>owner==='individual'?inputs:inputs.couple[owner];
  const configured=owners.some(o=>person(o).rothSchedule?.amounts || Object.keys(amounts[o]).length);
  const conversions=results.yearlyData.filter(row=>row.conversion>0);
  const total=real ? conversions.reduce((sum,row)=>sum+row.conversion/(1+display.inflation)**(row.year-start),0)
    : results.summary.totalConverted;
  const funds=results.yearlyData.some(row=>row.k401>0 || row.tradIra>0 || row.conversion>0 || row.w401k>0 || row.wIra>0)
    || display.balance401k>0 || display.balanceTradIra>0;
  const source=display.balance401k>0 && !display.balanceTradIra ? 'a pre-tax workplace plan' :
    display.balanceTradIra>0 && !display.balance401k ? 'a traditional IRA' : 'a pre-tax workplace plan or traditional IRA';
  return <div className="rx-start">
    <p className="rx-intro">A conversion moves money from {source} to a Roth IRA. You may pay additional tax in the conversion year and reduce taxes later.</p>
    <div className="rx-current">
      <CalendarDays size={22} aria-hidden="true"/>
      <span>Current plan</span>
      <strong>{!ready ? 'Projection unavailable' : conversions.length ?
        money(total)+' projected in '+(real?'today’s':'future')+' dollars · '+yearSpan(conversions[0].year,conversions.at(-1).year,inputs)
        : configured ? 'No projected conversions' : 'No conversions planned'}</strong>
      {ready && years.length>0 && (configured || conversions.length>0) && <button type="button" className="metric-jump" onClick={onCurrent}>See my yearly conversions</button>}
    </div>
    {owners.map(owner=><Milestones key={owner} person={person(owner)} {...{owner,inputs,start}}/>)}
    {!years.length ? <p className="rx-caution">Extend your plan through retirement to compare conversions. <button className="metric-jump" onClick={()=>onPage('basics')}>Review ages</button></p> :
      <p>The planner can test conversions {owners.length===2?'from each person’s retirement year. The first available year is ':'starting in '}{yearInText(years[0].year,inputs)}.</p>}
    {!funds && ready && <p className="rx-caution">The plan shows no pre-tax retirement funds. Check your balances and future contributions before comparing schedules. <button className="metric-jump" onClick={()=>onPage('savings')}>{editAccountsTitle}</button></p>}
    {ready && years.length>0 && <form onSubmit={e=>{e.preventDefault();if(manual) onEdit(); else onCompare();}}>
      <fieldset className="rx-paths">
        <legend>How would you like to start?</legend>
        <label><input type="radio" name="roth-path" checked={!manual} onChange={()=>setManual(false)}/>
          <span><strong>Compare options for me</strong>See how different schedules affect taxes, healthcare costs and the money you could have left.</span></label>
        <label className="rx-custom"><input type="radio" name="roth-path" checked={manual} onChange={()=>setManual(true)}/>
          <span><strong>Enter an amount</strong>Try one year or repeat an amount for several years.</span></label>
      </fieldset>
      <div className="rx-actions">
        <button className="primary-action">{manual?'Edit yearly amounts':'Compare Roth options'} <ArrowRight size={18} aria-hidden="true"/></button>
        <span>This preview won’t edit your plan or move money.</span>
      </div>
    </form>}
  </div>;
}
