import {useState} from 'react';
import {fmtMoneyFull as money, getDisplayInputs} from '../finance/engine.js';
import {yearInText,yearSpan} from './yearLabels.js';
import {AgeRoad} from './AgeRoad.jsx';
import {timelineEvents} from './timelineModel.js';
import {ownersFor,scheduleYears} from './rothAnalysis.js';
import {editableRothAmounts} from './rothAmounts.js';
import {hasRothConversionFunds} from './rothOptions.js';
import {editAccountsTitle} from './accountSections.js';

// The dates that shape a conversion: when pay stops, coverage and benefits start, and withdrawals become required.
const dates=new Set(['retirement','medicare','social','rmd','shortfall']);

export function RothStart({inputs,results,onCompare,onEdit,onCurrent,onPage,onGo,ready,real,missingBudget}) {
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
  const funds=hasRothConversionFunds(display,results);
  const source=display.balance401k>0 && !display.balanceTradIra ? 'a pre-tax workplace plan' :
    display.balanceTradIra>0 && !display.balance401k ? 'a traditional IRA' : 'a pre-tax workplace plan or traditional IRA';
  return <div className="rx-start">
    <p className="rx-intro">A conversion moves money from {source} to a Roth IRA. You may pay additional tax in the conversion year and reduce taxes later.</p>
    <div className="rx-current">
      <span>Current plan</span>
      <strong>{!ready ? 'Projection unavailable' : conversions.length ?
        money(total)+' projected in '+(real?'today’s':'future')+' dollars, '+yearSpan(conversions[0].year,conversions.at(-1).year,inputs)
        : configured ? 'No projected conversions' : 'No conversions planned'}</strong>
      {ready && years.length>0 && (configured || conversions.length>0) && <button type="button" className="text-action" onClick={onCurrent}>See my yearly conversions</button>}
    </div>
    {ready && <AgeRoad rows={results.yearlyData} summary={results.summary} missingBudget={missingBudget}
      events={timelineEvents(inputs,results,real).filter(event=>dates.has(event.type))}/>}
    {!years.length ? <p className="notice" data-level="warning">Extend your plan through retirement to compare conversions. <button className="text-action" onClick={()=>onGo({setting:'planThroughAge'})}>Review ages</button></p> :
      <p>The planner can test conversions {owners.length===2?'from each person’s retirement year. The first available year is ':'starting in '}{yearInText(years[0].year,inputs)}.</p>}
    {!funds && ready && <p className="notice" data-level="warning">The plan shows no pre-tax retirement funds. Check your balances and future contributions before comparing schedules. <button className="text-action" onClick={()=>onPage('savings')}>{editAccountsTitle}</button></p>}
    {ready && years.length>0 && <form onSubmit={e=>{e.preventDefault();if(manual) onEdit(); else onCompare();}}>
      <fieldset className="rx-paths">
        <legend>How would you like to start?</legend>
        <label><input type="radio" name="roth-path" checked={!manual} onChange={()=>setManual(false)}/>
          <span><strong>Compare options for me</strong>See how different schedules affect taxes, healthcare costs and the money you could have left.</span></label>
        <label className="rx-custom"><input type="radio" name="roth-path" checked={manual} onChange={()=>setManual(true)}/>
          <span><strong>Enter an amount</strong>Try one year or repeat an amount for several years.</span></label>
      </fieldset>
      <div className="rx-actions">
        <button className="primary-action">{manual?'Edit yearly amounts':'Compare Roth options'}</button>
        <span>This preview won’t edit your plan or move money.</span>
      </div>
    </form>}
  </div>;
}
