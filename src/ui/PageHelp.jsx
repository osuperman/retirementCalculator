import { useId } from 'react';
import { pageGuide } from './pageGuides.js';
import { useHeaderMenu } from './useHeaderMenu.js';
import './PageHelp.css';

export function HelpMenu({beginner,onView,onGuide,onExplain,onGlossary,onGo,onAssistant,assistantOpen}) {
  const {open,rootProps,triggerProps,panelProps} = useHeaderMenu();
  const description = useId();
  return <div className="planner-help-menu" {...rootProps}>
    <button type="button" id="planner-help-trigger" {...triggerProps}>Help <span aria-hidden="true"/></button>
    <div className="help-options" hidden={!open} {...panelProps}>
      <button type="button" onClick={onGuide}>Page guide</button>
      <button type="button" aria-haspopup="dialog" onClick={onExplain}>Explain my numbers</button>
      <button type="button" aria-haspopup="dialog" onClick={()=>onGlossary('')}>Glossary</button>
      <button type="button" aria-haspopup="dialog" onClick={()=>onGo({tool:'questions'})}>Retirement questions</button>
      {onAssistant && <><button type="button" className="help-assistant" aria-expanded={assistantOpen}
        aria-describedby={description+'-sharing'} onClick={onAssistant}>Ask AI about this plan</button>
      <p id={description+'-sharing'}>Review the financial details you’d share before sending a question.</p></>}
      <div className="help-preferences">
        <button type="button" aria-haspopup="dialog" onClick={()=>onGo({tool:'reading'})}>Reading preferences</button>
        <div className="control-switch help-mode" role="group" aria-label="Planner view" aria-describedby={description}>
          <button type="button" aria-pressed={beginner} onClick={()=>onView('beginner')}>Guided</button>
          <button type="button" aria-pressed={!beginner} onClick={()=>onView('advanced')}>Compact</button>
        </div>
        <p id={description}>Guided shows page instructions and menu hints. Compact hides them. Both use the same calculations.</p>
      </div>
    </div>
  </div>;
}

export function PageHelp({tab,page,beginner,expanded,onToggle,onGlossary,onGo,temporary,guided,collapsible}) {
  const inline = collapsible && expanded === 'inline';
  // A first answer comes before its guide. Help still opens it.
  const open = expanded == null ? beginner && !collapsible && !(guided==='rough' && tab==='plan') : !!expanded;
  if (!open && !temporary && !collapsible) return null;
  const guide = pageGuide(tab,page);
  function closeGuide() {
    onToggle(false);
    document.getElementById('planner-help-trigger')?.focus();
  }
  return <section aria-label="Page guide" className="page-help print:hidden">
    {temporary && <p role="status">This browser could not save your view preference. It will apply during this visit.</p>}
    {collapsible && (!open || inline) && <button type="button" id="summary-guide-button" className="text-action" aria-expanded={open}
      onClick={()=>onToggle(open ? false : 'inline')}>{open ? 'Hide Summary guide' : 'Show Summary guide'}</button>}
    {open && <div className="help-guide">
      <div className="guide-title">
        <h3 id="page-guide-heading" tabIndex={-1}>{guide.purpose}</h3>
        {!inline && <button className="text-action" type="button" onClick={closeGuide}>Close guide</button>}
      </div>
      <ol>{guide.steps.map((step,i)=><li key={step}><span aria-hidden="true">{i+1}</span>{step}</li>)}</ol>
      <div className="help-links">
        <div><span>Terms</span>{guide.terms.map(term=>
          <button className="text-action" type="button" key={term} aria-haspopup="dialog" onClick={()=>onGlossary(term)}>{term}</button>)}</div>
        {!(guided && ['settings','budget'].includes(tab)) &&
          <button className="text-action" type="button" onClick={()=>onGo(guide.next.route)}>{guide.next.label}</button>}
      </div>
    </div>}
  </section>;
}
