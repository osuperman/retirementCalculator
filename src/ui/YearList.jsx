import { useRef, useState } from 'react';
import { yearGroups } from './yearNavigation.js';
import { PageTabs, TabPanel } from './PageTabs.jsx';

export function YearList({ years, selected, onSelect, onShowAll, children }) {
  const [keyOnly, filter] = useState(false);
  const [picker, show] = useState(false);

  const trigger = useRef(null);
  const current = years.find(item => item.year === selected);
  const groups = yearGroups(years, selected, keyOnly);
  const active = groups.find(group => group.items.includes(current));
  const [expanded, expand] = useState({});
  const [last, remember] = useState({selected,phase:active.id});
  if (last.selected !== selected || last.phase !== active.id) {
    remember({selected,phase:active.id});
    expand({...expanded, [active.id]:true});
  }
  function choose(year) {
    onSelect(year);
    show(false);
    if (picker) trigger.current.focus();
    else {
      const heading = trigger.current.closest('.year-inspector')?.querySelector('h2');
      if (heading && heading.getBoundingClientRect().bottom < 0) {
        heading.focus({preventScroll:true});
        heading.scrollIntoView({block:'center'});
      }
    }
  }
  function move(event) {
    if (!event.target.hasAttribute('data-year')) return;
    const buttons = [...event.currentTarget.querySelectorAll('[data-year]')];
    const index = buttons.indexOf(event.target);
    const target = {ArrowDown:index+1, ArrowUp:index-1, Home:0, End:buttons.length-1}[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const next = buttons[target];
    if (!next) return;
    next.focus();
    onSelect(Number(next.dataset.year));
  }
  return <nav className="year-navigation print:hidden" aria-label="Choose a year">
    {children}
    <button className="year-change text-action" type="button" ref={trigger} aria-expanded={picker}
      onClick={() => { show(!picker); expand({...expanded,[active.id]:true}); }}>
      {picker ? 'Hide the list of years' : 'Choose from a list of years'}
    </button>
    <div className="year-list" data-open={picker}>
      <div className="year-nav-top"><strong>Your years</strong>
        <button type="button" className="secondary-action year-show-all" onClick={() => {show(false); onShowAll();}}>See all years</button>
      </div>
      <PageTabs id="year-filter" label="Years to list" className="year-filter" tabs={[['every','Every year'],['key','Key years']]}
        value={keyOnly ? 'key' : 'every'} onChange={key => {filter(key === 'key'); expand({[active.id]:true});}}/>
      <TabPanel id="year-filter" value={keyOnly ? 'key' : 'every'}>
      <div className="year-columns"><span>Age and year</span><span>Year-end value</span></div>
      <div onKeyDown={move}>{groups.map(({phase,id,start,end,items}) => {
        const open = Boolean(expanded[id]);
        return <div key={id}>
          <button type="button" className="phase-toggle" aria-expanded={open}
            onClick={() => expand(previous=>({...previous,[id]:!open}))}>
            <span aria-hidden="true">{open ? '⌄' : '›'}</span>
            <strong>{phase}</strong><span>{start === end ? 'Age '+start : 'Ages '+start+'–'+end}</span>
          </button>
          {open && items.map(item => <button type="button" key={item.year} data-year={item.year}
            aria-current={item === current ? 'date' : undefined} onClick={() => choose(item.year)}>
            <span><strong>{item.age}</strong> {item.year}</span><strong>{item.value}</strong>
            {item.events.map(({tag}) => <small key={tag}>{tag}</small>)}
            {item.homeSale && <small>Home sale</small>}
            {item.inheritance && <small>Inheritance</small>}
            {item.gap && <small className="year-list-short">⚠ Money runs short</small>}
          </button>)}
        </div>;
      })}</div>
      </TabPanel>
    </div>
  </nav>;
}
