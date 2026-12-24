import { memo } from 'react';

// Keep nearby drafts mounted without feeding edits into hidden pages.
const Content=memo(function Content({children}) { return children; },(_,next)=>!next.active);
export function PlannerPage({id,active,keep,children}) {
  const visible=id===active;
  if (!visible && !keep.has(id)) return null;
  return <div className="planner-page" hidden={!visible}>
    <Content active={visible}>{children}</Content>
  </div>;
}
