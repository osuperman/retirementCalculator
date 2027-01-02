import { useId } from 'react';
import { buildReviewItems } from './reviewModel.js';
import { ReviewActions } from './ReviewActions.jsx';
import { Fold } from './SectionRow.jsx';
import { reviewTopics } from './sectionSummaries.js';

// A hypothetical change can trigger notices for fields that do not exist in
// the current plan. Only offer jumps for issues in the open plan.
export function ProjectionNotice({item,previewOnly,onSetting,onGo,onYear}) {
  const id=useId();
  const yearLink=onYear || (year=>onGo({yearTab:'summary',projectedYear:year}));
  return <div className="projection-notice">
    <p id={id}>{previewOnly ? <><strong>Preview only. </strong>{item.message}</> : item.hint || item.message}</p>
    {!previewOnly && (item.targets.length>0 || item.year) && <div className="review-actions print:hidden">
      <ReviewActions item={item} descriptionId={id} onSetting={onSetting} onYear={yearLink}/>
    </div>}
  </div>;
}

export function ProjectionNotices({inputs,notices,results,currentNotices=results?.summary.modelNotices ?? notices,shown=[],className='',...actions}) {
  if (!notices?.length) return null;
  const items=buildReviewItems(notices,inputs,results?.summary.blockers,results?.yearlyData)
    .filter(item=>!item.targets.length || !item.targets.every(target=>shown.some(existing=>
      existing.owner===target.owner && existing.fields.includes(target.fields[0]))));
  if (!items.length) return null;
  const first=items[0];
  const label=!currentNotices.includes(first.message) ? 'Preview only: ' : first.blocking ? 'Must fix: ' : '';
  return <Fold className={'notice projection-notices '+className} data-level={items.some(item=>item.blocking) ? 'warning' : undefined}
    title={label+reviewTopics(items)} value={items.length+(items.length===1?' item':' items')}>
    {items.map(item=><ProjectionNotice key={item.message} item={item}
      previewOnly={!currentNotices.includes(item.message)} {...actions}/>)}
  </Fold>;
}

export function ProjectionBlocker({inputs,results,onGo,onYear,onSetting,children}) {
  const {modelNotices,blockers}=results.summary;
  const items=buildReviewItems(modelNotices,inputs,blockers,results.yearlyData);
  const cause=items.find(item=>item.blocking) || items.find(item=>item.year) || items[0];
  return <div className="projection-blocker">
    <strong>{children}</strong>
    {cause ? <ProjectionNotice item={cause} {...{onGo,onYear,onSetting}}/> :
      <button type="button" className="text-action" onClick={()=>onGo({setting:'planThroughAge'})}>Edit ages and dates in Basics</button>}
  </div>;
}
