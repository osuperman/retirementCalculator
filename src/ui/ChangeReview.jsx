import { yearLabel } from './yearLabels.js';
import { useMemo, useState } from 'react';
import { fmtMoneyFull, simulatePlan } from '../finance/engine.js';
import { compareBaseline } from './planComparison.js';
import { changeGroups, effectDescription, testSetting } from './changeEffects.js';
import { hasRetirementSpending } from './planStories.js';
import { ProjectionBlocker } from './ProjectionNotices.jsx';
import './ChangeReview.css';

function changeList(changes) {
  return <ul className="baseline-changes">{changes.map(change => <li key={change.path}>
    <strong>{change.label}</strong> · {change.before} → {change.after}
  </li>)}</ul>;
}

function TestOneChange({source, inputs, groups, previewing, onUndo}) {
  const [choice,setChoice] = useState('');
  const [last,setLast] = useState(null);
  const selected = groups.find(group => group.key === choice) ?? groups[0];
  const result = last?.source === source && last.inputs === inputs && selected.key === last.key ? last.result : null;
  return <div className="single-change">
    <label>What if this were the only change?
      <select value={selected.key} onChange={event => {setChoice(event.target.value);setLast(null);}}>
        {groups.map(group => <option key={group.key} value={group.key}>{group.title}</option>)}
      </select>
    </label>
    {selected.changes.length === 1 ?
      <p>{selected.changes[0].before} → {selected.changes[0].after}</p> :
      <details><summary>Review {selected.changes.length} linked entries</summary>{changeList(selected.changes)}</details>}
    <button type="button" className="primary-action" onClick={() => setLast({
      source, inputs, key:selected.key, result:testSetting(source,inputs,selected),
    })}>Test this change alone</button>
    <div role="status">
      {result?.effect && <p>{result.effect}</p>}
      {result?.issue && <p>{result.issue}</p>}
    </div>
    {result?.undo && (previewing ? <p>Return to the Expected forecast to undo individual changes in your plan.</p> :
      <>
        {result.checkAccounts && <p>Undoing this balance also restores the previous list of accounts for this balance.</p>}
        <div className="baseline-actions">
          <button className="text-action" type="button" onClick={() => onUndo(result.undo,selected.title)}>
            {selected.changes.length === 1 ? 'Undo just this change' : 'Undo these linked entries'}
          </button>
          <button className="text-action" type="button" onClick={() => setLast(null)}>Keep my change</button>
        </div>
      </>)}
    <p className="muted">This test leaves the plan untouched. Changes can affect each other, so their individual effects may not add up.</p>
  </div>;
}

export function ChangeReview({comparison, baseline, savedInputs, inputs, results, previewing, onEdit,
  onCapture, onRestore, simulationStatus, onGo, onSetting}) {
  const [fromSave,setFromSave] = useState(false);
  const [lastUndo,setLastUndo] = useState(null);
  const useSave = Boolean(fromSave && savedInputs);
  const source = useMemo(() => useSave ? {inputs:savedInputs, results:simulatePlan(savedInputs)} : baseline,
    [baseline,savedInputs,useSave]);
  const diff = useMemo(() => useSave ? compareBaseline(source,inputs,results) : comparison,
    [source,inputs,results,comparison,useSave]);
  const groups = useMemo(() => changeGroups(diff?.changes ?? []), [diff]);
  const modeChanged = diff?.changes.some(change => change.path === 'mode');
  const shown = modeChanged ? 1 : 2;
  const redo = lastUndo && lastUndo.source === source && lastUndo.inputs === inputs && !previewing ? lastUndo : null;
  function undoOne(next,title) {
    setLastUndo({source,inputs:next,previous:inputs,title});
    onEdit(next);
  }
  const prior=useSave?'Your last save':'Your starting point';
  const next=useSave?'Switch to “My starting point” to compare against a different version.':
    'Choose “Compare from here instead” to use the current plan as your starting point.';
  const equalDates = source?.results.yearlyData[0]?.year === results?.yearlyData[0]?.year &&
    diff?.beforeEnding != null && diff?.afterEnding != null;
  return <section className="baseline-controls" aria-label="What changed">
    <h3>What changed and why?</h3>
    {savedInputs && <label>Compare my edits with
      <select value={useSave ? 'saved' : 'baseline'} onChange={event => setFromSave(event.target.value === 'saved')}>
        <option value="baseline">My starting point</option>
        <option value="saved">My last save</option>
      </select>
    </label>}
    {redo && <div className="baseline-actions">
      <span role="status">Undid “{redo.title}”. Your saved plan is unchanged.</span>
      <button className="text-action" type="button" onClick={() => {onEdit(redo.previous);setLastUndo(null);}}>Redo that change</button>
    </div>}
    {!diff?.changed ? <p>{useSave ? 'Your edits match the last save.' : 'Nothing has changed yet. Try adjusting a slider above.'}</p> : <>
      {results.summary.calculationValid===false ?
        <ProjectionBlocker {...{inputs,results,onSetting,onGo}}>Complete the current projection to compare your changes.</ProjectionBlocker> :
        !hasRetirementSpending(inputs,results) ? <p>Enter everyday retirement costs or confirm $0 to compare your changes.{' '}
          <button type="button" className="text-action" onClick={()=>onGo({tab:'lifestyle'})}>Review everyday costs</button></p> :
        diff.provisional ? <p>{prior} has an incomplete projection. {next}</p> :
        source && !hasRetirementSpending(source.inputs,source.results) ? <p>{prior} has no everyday retirement costs. {next}</p> :
        <>
          {source && <p role="status"><strong>{effectDescription(source.results,results)}</strong></p>}
          <dl className="baseline-impact">
            <div><dt>First year with a shortfall</dt><dd>{diff.beforeYear?yearLabel(diff.beforeYear,source.results):'None'} → {diff.afterYear?yearLabel(diff.afterYear,results):'None'}</dd></div>
            {equalDates ? <>
              <div><dt>Portfolio value in {yearLabel(diff.afterHorizon,results)}</dt><dd>{fmtMoneyFull(diff.beforeEnding)} → {fmtMoneyFull(diff.afterEnding)}</dd></div>
              <div><dt>Difference</dt><dd>{diff.ending > 0 ? '+' : diff.ending < 0 ? '−' : ''}{fmtMoneyFull(Math.abs(diff.ending))}</dd></div>
            </> : <div><dt>Age the plan ends</dt><dd>{diff.beforeEndAge} → {diff.endAge}</dd></div>}
          </dl>
          <p className="muted">Amounts above are in future dollars.</p>
        </>}
      {diff.changes.length > 0 ? changeList(diff.changes.slice(0,shown)) : <p>Only details outside this projection have changed.</p>}
      {modeChanged && <p>A household change affects many settings at once. Compare the two versions as a whole.</p>}
      {diff.changes.length > shown && <details><summary>See all {diff.changes.length} changes</summary>{changeList(diff.changes)}</details>}
      {source && onEdit && groups.length > 0 && <TestOneChange source={source} inputs={inputs} groups={groups}
        previewing={previewing} onUndo={undoOne}/>}
    </>}
    {simulationStatus && <p>{simulationStatus}</p>}
    {!useSave && <div className="baseline-actions">
      <button className="text-action" type="button" onClick={onRestore} disabled={!comparison?.changed}>Undo these changes</button>
      <button className="text-action" type="button" onClick={onCapture} disabled={!comparison?.changed}>Compare from here instead</button>
    </div>}
    <p className="muted">{useSave ? 'Switch back to your starting point to undo all changes.' :
      'Your starting point is the plan you opened or the last time you chose “Compare from here instead”.'}</p>
  </section>;
}
