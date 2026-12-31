import { useState } from 'react';
import {ageLabel, yearLabel} from './yearLabels.js';
import { fmtMoneyFull, getDisplayInputs } from '../finance/engine.js';
import { clearShock, stressEffect, stressFigures, stressNotice, stressOptions, stressTrial } from './stressModel.js';
import { Impact, StressRange, ReturnOrder } from './StressAnalysis.jsx';
import { ProjectionBlocker, ProjectionNotices } from './ProjectionNotices.jsx';
import { PageTabs, TabPanel } from './PageTabs.jsx';
import './StressLab.css';

function TrialResults({inputs,results,report,real,onSave,onYear,onIncome,onGo,onSetting}) {
  const trials = [{name:'Current plan',plan:inputs,results},...report];
  const figures = trials.map(trial => stressFigures(trial.results,trial.plan,real));
  const tested = trials.at(-1);
  const [index,select]=useState(report.length-1);
  const detail=report[index] ?? tested;
  const warnings = [...new Set(report.flatMap(trial => trial.results.summary.modelNotices ?? []))];
  const cash = n => Number.isFinite(n) ? fmtMoneyFull(n) : '—';
  const outlook=i=>figures[i].firstGap
    ? 'First shortfall in '+yearLabel(figures[i].firstGap,trials[i].results)
    : 'Covered through '+yearLabel(figures[i].end,trials[i].results);
  return <section className="stress-results" aria-label="Stress results">
    <div className="stress-heading">
      <h3>{detail.notice?.title ?? 'When could you first come up short?'}</h3>
      <button type="button" className="primary-action" onClick={() => onSave(tested.plan,tested.name)}>Save {report.length > 1 ? 'combined test' : 'test'} as a new plan</button>
    </div>
    {detail.notice && <p>{detail.notice.detail} {detail.notice.income && <button className="text-action" type="button" onClick={onIncome}>Review income →</button>}</p>}
    <div className="stress-first" role="status">
      <div>Current plan<strong>{outlook(0)}</strong></div>
      <div>{detail.name}<strong>{detail.unchanged ? 'Same as current plan' : outlook(index+1)}</strong></div>
      <div>Total still needed · {real?'today’s dollars':'future dollars'}<strong>{cash(figures[0].unpaid)} → {cash(figures[index+1].unpaid)}</strong>
        {figures[index+1].end!==figures[0].end && 'Different end years'}</div>
    </div>
    <div className="stress-scroll" role="region" aria-label="Stress comparison" tabIndex={0}>
      <table>
        <thead><tr><th scope="col">Test</th><th scope="col">First year with a shortfall</th><th scope="col">Total still needed</th><th scope="col">End year</th><th scope="col">Ending portfolio value</th></tr></thead>
        <tbody>{trials.map(({name},index) => {
          const {firstGap,unpaid,end,total} = figures[index];
          return <tr key={name} aria-selected={trials[index]===detail}><th scope="row">{index===0?name:
            <button className="text-action" type="button" aria-pressed={trials[index]===detail} onClick={()=>select(index-1)}>{name}</button>}</th>
            <td className={firstGap ? 'stress-gap' : ''}>{firstGap ? yearLabel(firstGap,trials[index].results) : 'None'}</td><td>{cash(unpaid)}</td>
            <td>{yearLabel(end,trials[index].results)}</td><td>{cash(total)}</td>
          </tr>;
        })}</tbody>
      </table>
    </div>
    {report.length > 1 && <div className="stress-select">
      <label className="stress-choice">Compare with current plan
        <select value={index} onChange={event=>select(Number(event.target.value))}>
          {report.map((trial,i)=><option key={trial.name} value={i}>{trial.name}</option>)}
        </select>
      </label>
      {detail!==tested && <button className="text-action" type="button" onClick={()=>onSave(detail.plan,detail.name)}>Save selected test as a new plan</button>}
    </div>}
    <Impact key={detail.name} open={trials[0]} trial={detail} real={real} onYear={onYear} matched={!detail.unchanged}>
      <p>Each row tests one change to your current plan. {report.length > 1 && 'The last row combines all selected changes.'} These tests show what could happen under those conditions. They can’t tell you how likely each setback is.</p>
      <p>{real ? 'Today’s dollars, using each row’s inflation rate.' : 'Future dollars.'} {figures.some(item => item.end !== figures[0].end) && 'Longer plans cover more years. Compare end dates before using the totals.'}</p>
      <ProjectionNotices {...{inputs,results,onSetting,onGo,onYear}} notices={warnings}/>
      {figures[0].firstGap && <button className="text-action" type="button" onClick={() => onYear(figures[0].firstGap)}>See {yearLabel(figures[0].firstGap,results)} in your current plan →</button>}
    </Impact>
  </section>;
}

export function StressLab({inputs,results,real,onApply,onSave,onYear,onIncome,onGo,onSetting,initialMode='setbacks',initialStress='crash'}) {
  const [mode,setMode]=useState(initialMode);
  const [draft,setDraft] = useState(null);
  const options = stressOptions(inputs);
  const first=options.find(o=>o.id===initialStress && !o.disabled)?.id ?? 'crash';
  const {selected,values} = draft ?? {selected:[first],values:{}};
  const {error,report} = draft?.inputs===inputs ? draft : {};
  const chosen = options.filter(option => selected.includes(option.id));
  const shock = (inputs.mode === 'couple' ? inputs.couple.shared : inputs).retirementShockRate;
  const update = patch => setDraft({inputs,selected,values,...patch});
  const blocked = !results.summary.calculationValid || !results.yearlyData.length;
  function test(ids,name) {
    const trial=stressTrial(inputs,ids,values);
    const id=ids.includes('benefits') ? 'benefits' : ids[0];
    const year=id==='benefits' ? getDisplayInputs(trial.plan).ssReductionYear : null;
    const effect=stressEffect(results,trial.results,year);
    const notice=stressNotice(id,inputs,year,[effect]);
    return {name,...trial,notice,unchanged:!effect.changed};
  }
  function run(event) {
    event.preventDefault();
    try {
      const tests = chosen.map(({id,name}) => test([id],name));
      if (chosen.length > 1) tests.push(test(selected,'Combined stress'));
      update({report:tests});
    } catch (err) {update({error:err.message});}
  }
  return <div className="stress-lab">
    <PageTabs id="stress" label="Test type" view={mode} value={mode} onChange={setMode}
      tabs={[['setbacks','Setbacks'],['limits','Test a range'],['sequence','Return order']]}/>
    <TabPanel id="stress" value={mode}>
    {shock != null && <div className="notice" data-level="warning">
      <span>Your plan already uses a {(shock*100).toLocaleString('en-US')}% first-year investment return in retirement. We’ll use that return in the other tests unless you change it below.</span>
      <button className="text-action" type="button" onClick={() => onApply(clearShock(inputs))}>Remove first-year override</button>
    </div>}
    {blocked && <ProjectionBlocker {...{inputs,results,onSetting,onGo,onYear}}>We need a projection before we can test a setback.</ProjectionBlocker>}
    {!blocked && mode==='limits' && <StressRange initialStress={first} inputs={inputs} results={results} real={real} onSave={onSave} onYear={onYear} onIncome={onIncome}/>}
    {!blocked && mode==='sequence' && <ReturnOrder key={JSON.stringify(inputs)} inputs={inputs} results={results} real={real} onYear={onYear}/>}
    {mode==='setbacks' && <>
      <p>Try one setback or combine several. You can change any of the examples. Running a test leaves your current plan unchanged.</p>
      <div className="stress-setbacks">
        <form onSubmit={run}>
          <div className="stress-choices">
            {options.map(({id,name,note,fields,disabled}) => {
              const enabled = selected.includes(id);
              return <div className="stress-option" key={id}>
                <label className="stress-pick">
                  <input type="checkbox" checked={enabled} disabled={disabled}
                    onChange={() => update({selected:enabled ? selected.filter(item => item !== id) : [...selected,id]})} />
                  <strong>{name}</strong>
                </label>
                {disabled && <p>The planning age limit is 125.</p>}
                {enabled && <>
                  <div className="stress-fields">
                    {fields.map(({field,value,label,min,max,percent}) => <label key={field}>{label}
                      <input type="number" min={min} max={max} step={percent?'any':1} required
                        value={values[field] ?? value} onChange={e => update({values:{...values,[field]:e.target.value}})} />
                      {field.endsWith('Year') && <small>{ageLabel(values[field] ?? value,results)}</small>}
                    </label>)}
                  </div>
                  <p>{note}</p>
                </>}
              </div>;
            })}
          </div>
          <div className="stress-actions">
            <button className="primary-action" disabled={!selected.length || blocked}>Run {selected.length > 1 ? 'combined tests' : 'stress test'}</button>
            <button className="text-action" type="button" onClick={() => update({selected:[],values:{}})}>Clear selections</button>
            <span role="status">{report ? report.at(-1).notice?.title ?? (report.at(-1).name+' · '+(stressFigures(report.at(-1).results,report.at(-1).plan,real).firstGap
              ? 'You may need more to cover expenses.' : 'Your plan covers expenses in this test.')) : selected.length + ' selected'}</span>
          </div>
        </form>
        {error && <p role="alert" className="notice" data-level="problem">{error}</p>}
        {!error && !blocked && !report && <p className="stress-empty">Your results will appear here. Choose one or more setbacks, then run the test.</p>}
        {report && <TrialResults {...{inputs,results,report,real,onSave,onYear,onIncome,onGo,onSetting}}/>}
      </div>
    </>}
    </TabPanel>
  </div>;
}
