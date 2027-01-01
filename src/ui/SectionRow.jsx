import { useContext, useId } from 'react';
import { fmtMoneyFull } from '../finance/engine.js';
import { ReviewContext, ReviewLinkContext } from './ReviewContext.js';
import { ReviewActions } from './ReviewActions.jsx';
import { moneyRole } from './moneyRoles.js';
import { reviewCaption, sectionReviews } from './sectionSummaries.js';

// Only color the amounts identified by the summary. A balance or a date
// alongside a payment keeps its usual ink.
export function ValueLine({ text, amount, role }) {
  const amounts = Array.isArray(amount) ? amount : [amount];
  const parts = [];
  let rest = text;
  for (const number of amounts) {
    if (!Number.isFinite(number)) continue;
    const money = fmtMoneyFull(number);
    const start = rest.indexOf(money);
    if (start === -1) continue;
    const unit = rest.slice(start + money.length).match(/^ a (year|month)\b/)?.[0] ?? '';
    parts.push(rest.slice(0, start), <span key={parts.length} data-money={moneyRole(number, role)}>{money}{unit}</span>);
    rest = rest.slice(start + money.length + unit.length);
  }
  return <>{parts}{rest}</>;
}

// A closed section on a results page. Its row keeps the main figure in view.
export function Fold({className, children, ...row}) {
  return <details className={className}><SectionRow {...row}/><div className="fold-body">{children}</div></details>;
}

export function SectionRow({
  as = 'summary', title, description, shared, section, owner, check, checkAsValue,
  value: answer, detail, amount, detailAmount, role = 'out', ...props
}) {
  const Control = as;
  const id = useId();
  const reviews = useContext(ReviewContext);
  const onSetting = useContext(ReviewLinkContext);
  const issues = section ? sectionReviews(reviews, section, owner) : [];
  const review = reviewCaption(issues);
  const mustFix = issues.some(item => item.blocking);
  const labels = [check, !checkAsValue && review].filter(Boolean);
  const value = checkAsValue ? review || 'Nothing to check' : answer;
  const descriptions = [shared && 'shared', description && 'description', labels.length && 'check', value && 'value']
    .filter(Boolean).map(key => id + '-' + key).join(' ');
  const muted = value?.startsWith('Not entered') || value === 'Salary not entered' ||
    value === 'None added' || value === 'No home costs entered';
  return <><Control {...props} className="section-row" aria-labelledby={id}
    aria-describedby={descriptions || undefined}>
    <span className="section-label">
      <span id={id}>{title}</span>
      {shared && <span id={id+'-shared'} className="section-badge">Shared</span>}
      {labels.length > 0 && <span id={id+'-check'} className="section-check" data-must-fix={mustFix}>{labels.join(', ')}</span>}
      {description && <span id={id+'-description'} className="section-description">{description}</span>}
    </span>
    {value && <span id={id+'-value'} className="section-value" data-muted={muted}>
      {checkAsValue && review ? <span className="section-check" data-must-fix={mustFix}>{value}</span>
        : <ValueLine text={value} amount={amount} role={role}/>}
      {detail && <span className="section-detail"><ValueLine text={detail} amount={detailAmount} role={role}/></span>}
    </span>}
  </Control>
  {issues.length > 0 && onSetting && props['aria-expanded'] !== false &&
    <ul className="section-issues" data-must-fix={mustFix} aria-label={'Check entries in '+title}>
      {issues.map(item=><li key={item.id}>
        <span id={id+'-'+item.id}>{item.hint || item.message}</span>
        <span className="section-issue-actions">
          <ReviewActions item={item} owner={owner} descriptionId={id+'-'+item.id} onSetting={onSetting}/>
        </span>
      </li>)}
    </ul>}
  </>;
}
