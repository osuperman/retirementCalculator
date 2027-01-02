import { useEffect, useMemo, useRef, useState } from 'react';
import { fmtMoney, simulatePlan } from '../finance/engine.js';
import { compareBaseline } from './planComparison.js';
import { changeGroups, dollarBasis, isEstate, planEffect, planStanding, sameEnding, testSetting, undoSetting } from './changeEffects.js';
import { hasRetirementSpending } from './planStories.js';
import { ProjectionBlocker } from './ProjectionNotices.jsx';
import { Fold } from './SectionRow.jsx';
import './ChangeReview.css';

function Effect({source, plan, real, prior}) {
  const {coverage,short,before,after,change,year} = planEffect(source,plan,real);
  const share = value => Math.max(0,value) / Math.max(before,after) * 100 + '%';
  return <>
    <p className="result-bills" data-short={short}>{coverage}</p>
    {change === 0 && <p>{sameEnding}</p>}
    {change ? <>
      <p><strong className="result-change">{fmtMoney(Math.abs(change))} {change > 0 ? 'more' : 'less'}</strong> left in {year}, in {dollarBasis(real)}</p>
      <dl className="result-bars">
        {[[prior,before],['Now',after]].map(([label,value]) => <div key={label}>
          <dt>{label}</dt><dd style={{'--share':share(value)}}>{fmtMoney(value)}</dd>
        </div>)}
      </dl>
    </> : null}
  </>;
}

function Standing({plan, real}) {
  const {coverage,short,after,change,year} = planStanding(plan,real);
  return <>
    <p className="result-bills" data-short={short}>{coverage}</p>
    {change === 0 && <p><strong className="result-change">{fmtMoney(after)}</strong> left in {year}, in {dollarBasis(real)}</p>}
  </>;
}

// An edit, its linked entries and the ways to reverse or test it. Rows without fields can only be undone together.
function ChangeRow({row, source, inputs, real, canUndo, canTest, onUndo}) {
  const [tested,setTested] = useState(null);
  const [blocked,setBlocked] = useState(null);
  const current = note => note?.source === source && note.inputs === inputs;
  const showTest = canTest && current(tested);
  const result = useMemo(() => showTest ? testSetting(source,inputs,row,real) : null, [showTest,source,inputs,row,real]);
  const single = row.changes.length === 1 && row.changes[0];
  return <li className="change-row">
    <div className="change-line">
      <div><strong>{row.title}</strong>{single ? <>: {single.before} → {single.after}</> :
        <ul>{row.changes.map(change => <li key={change.path}>{change.label}: {change.before} → {change.after}</li>)}</ul>}</div>
      {canUndo && <button type="button" className="text-action" aria-label={'Undo '+row.title}
        onClick={() => setBlocked({source,inputs,issue:onUndo(row)})}>Undo</button>}
    </div>
    {canTest && <button type="button" className="text-action" aria-label={'Test this change alone: '+row.title}
      onClick={() => setTested({source,inputs})}>Test this change alone</button>}
    <div role="status">
      {result && <p>{result.issue ?? <><strong>On its own:</strong> {result.effect} Your plan is unchanged. Changes can affect each other, so their individual effects may not add up.</>}</p>}
      {current(blocked) && blocked.issue && <p>{blocked.issue}</p>}
    </div>
  </li>;
}

// The result stays above the entries (children) so an edit and its effect are on screen together.
export function ChangeReview({comparison, baseline, savedInputs, inputs, results, previewing, onEdit,
  onCapture, onRestore, simulationStatus, onGo, onSetting, real, children}) {
  const [fromSave,setFromSave] = useState(false);
  const [lastUndo,setLastUndo] = useState(null);
  const useSave = Boolean(fromSave && savedInputs);
  const source = useMemo(() => useSave ? {inputs:savedInputs, results:simulatePlan(savedInputs)} : baseline,
    [baseline,savedInputs,useSave]);
  const diff = useMemo(() => useSave ? compareBaseline(source,inputs,results) : comparison,
    [source,inputs,results,comparison,useSave]);
  const groups = useMemo(() => changeGroups(diff?.changes ?? []), [diff]);
  const modeChanged = diff?.changes.some(change => change.path === 'mode');
  const rows = [...groups, ...(diff?.changes ?? []).filter(change => !groups.some(group => group.changes.includes(change)))
    .map(change => ({key:change.path,title:change.label,changes:[change]}))];
  const shown = modeChanged ? 1 : 3;
  const redo = lastUndo && lastUndo.source === source && lastUndo.inputs === inputs && !previewing ? lastUndo : null;
  // The pressed button disappears with its edit. Keep keyboard users in the panel.
  const answer = useRef(null), heading = useRef(null), refocus = useRef(null);
  useEffect(() => {
    if (refocus.current && document.activeElement === document.body) refocus.current.focus();
    refocus.current = null;
  },[inputs,baseline]);
  function undoOne(row) {
    const {undo,issue,checkAccounts} = undoSetting(source,inputs,row);
    if (!undo) return issue;
    refocus.current = heading.current;
    setLastUndo({source,inputs:undo,previous:inputs,title:row.title,checkAccounts});
    onEdit(undo);
  }
  const listed = item => <ChangeRow key={item.key} row={item} {...{source,inputs,real}} onUndo={undoOne}
    canUndo={Boolean(item.fields) && !isEstate(item) && !previewing} canTest={Boolean(item.fields) && !isEstate(item) && groups.length > 1}/>;
  const prior=useSave?'Your last save':'The plan before these edits';
  const next=useSave?'Compare with the plan before these edits instead.':
    'Choose “Start comparing from here” to compare with your plan as it is now.';
  const blocked = !diff?.changed ? null :
    results.summary.calculationValid===false ?
      <ProjectionBlocker {...{inputs,results,onSetting,onGo}}>Complete the current projection to compare your changes.</ProjectionBlocker> :
    !hasRetirementSpending(inputs,results) ? <p>Enter everyday retirement costs or confirm $0 to compare your changes.{' '}
      <button type="button" className="text-action" onClick={()=>onGo({tab:'lifestyle'})}>Review everyday costs</button></p> :
    diff.provisional ? <p>{prior} has an incomplete projection. {next}</p> :
    !hasRetirementSpending(source.inputs,source.results) ? <p>{prior} has no everyday retirement costs. {next}</p> : null;
  return <>
  <div className="changes-result" ref={answer} tabIndex={-1}>
    <div role="status">
      {!diff?.changed ? <>
        {results.summary.calculationValid!==false && hasRetirementSpending(inputs,results) && <Standing plan={{inputs,results}} real={real}/>}
        <p>Edits apply now. You can undo them. Your saved plan stays the same until you save.</p>
      </> : !blocked && <Effect source={source} plan={{inputs,results}} real={real} prior={useSave ? 'Last save' : 'Before'}/>}
    </div>
    {blocked}
    {!useSave && comparison?.changed && <button className="text-action" type="button"
      onClick={() => {refocus.current = answer.current;onRestore();}}>Undo all edits</button>}
  </div>
  {children}
  <section className="baseline-controls" aria-label="Your edits">
    <h3 ref={heading} tabIndex={-1}>Your edits</h3>
    {savedInputs && <label>Compare with
      <select value={useSave ? 'saved' : 'baseline'} onChange={event => setFromSave(event.target.value === 'saved')}>
        <option value="baseline">Plan before these edits</option>
        <option value="saved">Last saved plan</option>
      </select>
    </label>}
    {redo && <div className="baseline-actions">
      <span role="status">Undid “{redo.title}”.{redo.checkAccounts && ' This also restored the previous list of accounts for this balance.'} Your saved plan is unchanged.</span>
      <button className="text-action" type="button" onClick={() => {refocus.current = heading.current;onEdit(redo.previous);setLastUndo(null);}}>Redo that change</button>
    </div>}
    {!diff?.changed ? !redo && <p>{useSave ? 'Your edits match the last save.' : 'Nothing has changed yet. Try adjusting a slider above.'}</p> : <>
      {rows.length > 0 ? <ul className="baseline-changes">{rows.slice(0,shown).map(listed)}</ul> : <p>Only details outside this projection have changed.</p>}
      {modeChanged && <p>A household change affects many settings at once. Compare the two versions as a whole.</p>}
      {rows.length > shown && <Fold title="More changes" value={rows.length-shown+(rows.length-shown === 1 ? ' change' : ' changes')}>
        <ul className="baseline-changes">{rows.slice(shown).map(listed)}</ul></Fold>}
      {previewing && groups.length > 0 && <p>Return to the Expected forecast to undo individual changes in your plan.</p>}
    </>}
    {simulationStatus && <p>{simulationStatus}</p>}
    {useSave ? <p className="muted">To undo everything at once, compare with the plan before these edits.</p> :
      comparison?.changed && <>
        <div className="baseline-actions">
          <button className="text-action" type="button" onClick={() => {refocus.current = heading.current;onCapture();}}>Start comparing from here</button>
        </div>
        <p className="muted">This keeps your edits and clears the list. Later edits are compared with your plan as it is now.</p>
      </>}
  </section>
  </>;
}
