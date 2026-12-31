import { defaultReading } from './readingPreferences.js';
import { ToolDialog } from './PlannerTools.jsx';

export function ReadingPreferences({value,change,temporary,onClose}) {
  const options=[
    ['contrast','Increase contrast','Use darker text, clearer outlines and stronger chart labels.'],
    ['space','Give controls more room','Make buttons and fields easier to select.'],
    ['simple','Simplify the view','Use the compact year table and collapse optional next steps. You can still open the full table.'],
  ];
  return <ToolDialog title="Reading preferences" onClose={onClose}>
    <p>Try a setting here. It takes effect right away and leaves your plan figures alone.</p>
    <fieldset className="reading-options">
      <legend>Text size</legend>
      <div className="control-switch reading-sizes">
        {Object.entries({standard:'Standard',large:'Large',extra:'Extra large'}).map(([size,title])=>
          <button key={size} aria-pressed={value.size===size} onClick={()=>change({...value,size})}>{title}</button>)}
      </div>
    </fieldset>
    {options.map(([key,title,detail])=><label key={key} className="reading-option">
      <input type="checkbox" checked={value[key]} onChange={e=>change({...value,[key]:e.target.checked})}/>
      <span><strong>{title}</strong><small>{detail}</small></span>
    </label>)}
    <p role="status">{temporary?'This browser couldn’t save your choices. They’ll last until you reload.':'Your preferences stay in this browser.'}</p>
    <div className="reading-actions">
      <button className="text-action" onClick={()=>change(defaultReading)}>Restore original settings</button>
      <button className="primary-action" onClick={onClose}>Done</button>
    </div>
  </ToolDialog>;
}
