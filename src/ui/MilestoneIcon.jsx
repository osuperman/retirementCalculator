import { milestoneColor, milestonePath } from './milestoneSymbols.js';

export function MilestoneIcon({type, plot=false}) {
  return <svg className="milestone-icon" data-milestone={type} aria-hidden="true" focusable="false"
    viewBox="-11 -11 22 22" width="22" height="22" x={plot ? -11 : undefined} y={plot ? -11 : undefined}>
    {type==='inheritance'
      ? <path d="M0-11L11 0 0 11-11 0Z" fill={milestoneColor(type)} stroke="var(--surface)" strokeWidth="1.5"/>
      : <circle r="10" fill={milestoneColor(type)} stroke="var(--surface)" strokeWidth="1.5"/>}
    <path d={milestonePath(type)} fill="none" stroke="var(--surface)" strokeWidth={['inheritance','shortfall'].includes(type)?2.2:1.6}
      strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
}
