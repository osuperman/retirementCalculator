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

// A section that opens below its row, on any page. The row keeps the main figure
// in view. Without a figure, say what is inside, such as "9 topics".
export function Fold({className='', children, title, description, value, detail, amount, detailAmount, role, check, ...details}) {
  return <details className={'fold '+className} {...details}>
    <SectionRow {...{title,description,value,detail,amount,detailAmount,role,check}}/>
    <div className="fold-body">{children}</div>
  </details>;
}

function useChecks(section, owner) {
  const reviews = useContext(ReviewContext);
  const issues = section ? sectionReviews(reviews, section, owner) : [];
  return { issues, review: reviewCaption(issues), mustFix: issues.some(item => item.blocking) };
}

// The value at the right of a row. The open section repeats it beside its heading.
export function SectionValue({ id, value: answer, detail, amount, detailAmount, role = 'out', checkAsValue, section, owner }) {
  const { review, mustFix } = useChecks(section, owner);
  const value = checkAsValue ? review || 'Nothing to check' : answer;
  if (!value) return null;
  const muted = value.startsWith('Not entered') || value === 'Salary not entered' ||
    value === 'None added' || value === 'No home costs entered';
  return <span id={id} className="section-value" data-muted={muted}>
    {checkAsValue && review ? <span className="section-check" data-must-fix={mustFix}>{value}</span>
      : <ValueLine text={value} amount={amount} role={role}/>}
    {detail && <span className="section-detail"><ValueLine text={detail} amount={detailAmount} role={role}/></span>}
  </span>;
}

// What the plan assumes and a link to each entry that needs another look.
export function SectionIssues({ title, section, owner }) {
  const id = useId();
  const onSetting = useContext(ReviewLinkContext);
  const { issues, mustFix } = useChecks(section, owner);
  if (!issues.length || !onSetting) return null;
  return <ul className="section-issues" data-must-fix={mustFix} aria-label={'Check entries in '+title}>
    {issues.map(item=><li key={item.id}>
      <span id={id+'-'+item.id}>{item.hint || item.message}</span>
      <span className="section-issue-actions">
        <ReviewActions item={item} owner={owner} descriptionId={id+'-'+item.id} onSetting={onSetting}/>
      </span>
    </li>)}
  </ul>;
}

// Name at the left, current value at the right. In the list beside an open section,
// `short` keeps one line of the value and a word for the check, because the section explains both.
export function SectionRow({
  as = 'summary', title, who, whoShown, description, section, owner, check, short, checkAsValue,
  value, detail, amount, detailAmount, role, brief, briefAmount, ...props
}) {
  const Control = as;
  const id = useId();
  const { review, mustFix } = useChecks(section, owner);
  const labels = [check, (short || !checkAsValue) && review && (!short ? review : mustFix ? 'Must fix' : 'To check')].filter(Boolean);
  const hasValue = short && checkAsValue ? !review : checkAsValue || value;
  const descriptions = [description && 'description', labels.length && 'check', hasValue && 'value']
    .filter(Boolean).map(key => id + '-' + key).join(' ');
  return <Control {...props} className="section-row" aria-labelledby={id}
    aria-describedby={descriptions || undefined}>
    <span className="section-label">
      <span id={id}>{who && <span className={whoShown ? undefined : 'sr-only'}>{who}: </span>}{title}</span>
      {labels.length > 0 && <span id={id+'-check'} className="section-check" data-must-fix={mustFix}>{labels.join(', ')}</span>}
      {description && <span id={id+'-description'} className="section-description">{description}</span>}
    </span>
    {hasValue && <SectionValue id={id+'-value'} {...{role,checkAsValue,section,owner}}
      {...short ? {value:brief ?? value, amount:brief ? briefAmount : amount} : {value,detail,amount,detailAmount}}/>}
  </Control>;
}
