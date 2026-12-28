import { memo, useSyncExternalStore } from 'react';
import { healthcareHeading, healthcareSection } from './navigation.js';

export function CurrentPage({ title, reading, detail }) {
  const {section} = useSyncExternalStore(reading.subscribe, reading.getSnapshot);
  const subtitle = detail || section;
  return <span className="return-current" aria-current="page">
    {title}
    {subtitle && <span>{subtitle===healthcareSection ? healthcareHeading : subtitle}</span>}
  </span>;
}

// Keep nearby drafts mounted without feeding edits into hidden pages.
const Content=memo(function Content({children}) { return children; },(_,next)=>!next.active);
export function PlannerPage({id,active,keep,children}) {
  const visible=id===active;
  if (!visible && !keep.has(id)) return null;
  return <div className="planner-page" hidden={!visible}>
    <Content active={visible}>{children}</Content>
  </div>;
}
