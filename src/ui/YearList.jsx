import { useEffect, useRef } from 'react';

// `years` holds display-ready entries: {year, age, balance, short, working}.
export function YearList({ years, selected, onSelect, active }) {
  const list = useRef(null);
  useEffect(() => {
    const box = list.current, option = box?.querySelector('[aria-selected=true]');
    if (!active || !option) return;
    // Scroll only the list; scrollIntoView would also move the page.
    if (option.offsetTop < box.scrollTop || option.offsetTop+option.offsetHeight > box.scrollTop+box.clientHeight)
      box.scrollTop = option.offsetTop-box.clientHeight/3;
  }, [selected, active]);
  const move = event => {
    const index = years.findIndex(item => item.year === selected);
    const target = {ArrowDown:index+1, ArrowUp:index-1, Home:0, End:years.length-1}[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const next = years[target];
    if (!next) return;
    onSelect(next.year);
    list.current.querySelector(`[data-year="${next.year}"]`)?.focus({preventScroll:true});
  };
  const groups = [['Working years', years.filter(item => item.working)], ['Retirement', years.filter(item => !item.working)]];
  return <div className="year-list" role="listbox" aria-label="Choose a year" ref={list} onKeyDown={move}>
    {groups.filter(([, items]) => items.length).map(([title, items]) => <div role="group" aria-label={title} key={title}>
      <p className="year-list-title" aria-hidden="true">{title}</p>
      {items.map(item => <div role="option" key={item.year} data-year={item.year} aria-selected={item.year === selected} tabIndex={item.year === selected ? 0 : -1} onClick={() => onSelect(item.year)}>
        <span>Age {item.age}<small>{item.year}</small></span>
        <span>{item.balance}{item.homeSale && <small>Home sale</small>}{item.short && <small className="year-list-short">Shortfall</small>}</span>
      </div>)}
    </div>)}
  </div>;
}
