import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState } from 'react';
import { lowerFirst, SETTINGS_PAGES } from './navigation.js';
import { SectionIssues, SectionRow, SectionValue } from './SectionRow.jsx';
import { scrollToWorkspaceElement, workspaceScrollOffset } from './revealSection.js';
import './SectionList.css';

const ListContext = createContext(null);
const capital = text => text[0].toUpperCase() + text.slice(1);
const label = ({who, title}) => who ? who + ': ' + lowerFirst(title) : title;

// The sections of an Edit my plan page. Their rows stay at the left with the current
// values, and the chosen one opens beside them. Without room for both, the list and
// the section take turns. `view` holds the choice for each page, so Back can restore it.
export function SectionList({page, view, onView, onOpen, onLeave, children}) {
  const root = useRef(null), list = useRef(null), moved = useRef(null);
  const [rows, setRows] = useState([]);
  const report = useCallback((id, row) => setRows(old => {
    const rest = old.filter(item => item.id !== id);
    if (row) rest.push({...row, id});
    rest.sort((a,b) => a.node.compareDocumentPosition(b.node) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
    // Keep each group together, where its first section stands.
    const place = row => rest.findIndex(item => item.page === row.page && item.group === row.group);
    return rest.map(item => [place(item), item]).sort((a,b) => a[0] - b[0]).map(([,item]) => item);
  }), []);
  const shown = {};
  for (const row of rows) if (!shown[row.page] || row.id === view.chosen[row.page]) shown[row.page] = row.id;
  const choose = id => {
    const width = list.current.offsetWidth;
    moved.current = id;
    if (!width || width >= root.current.offsetWidth - 1) onOpen();
    onView({chosen:{...view.chosen,[page]:id},open:true});
  };
  const leave = () => {
    moved.current = 'list';
    if (view.open && !list.current.offsetWidth) onLeave();
    else onView({...view,open:false});
  };
  useLayoutEffect(() => {
    const id = moved.current;
    moved.current = null;
    if (!id) return;
    if (id === 'list') {
      const row = list.current.querySelector('[aria-current]');
      row?.focus({preventScroll:true});
      row?.scrollIntoView({block:'nearest'});
      return;
    }
    document.getElementById(id)?.querySelector('.section-heading > h3').focus({preventScroll:true});
    if (root.current.getBoundingClientRect().top < workspaceScrollOffset() - 24 || !list.current.offsetWidth) scrollToWorkspaceElement(root.current);
  }, [view]);
  // A list taller than the window scrolls until its last row shows, then stays.
  useLayoutEffect(() => {
    const size = new ResizeObserver(() => list.current?.style.setProperty('--list-height', list.current.offsetHeight + 'px'));
    size.observe(list.current);
    return () => size.disconnect();
  }, []);
  const title = SETTINGS_PAGES.find(([id]) => id === page)[1];
  const here = rows.filter(row => row.page === page);
  return <ListContext.Provider value={{rows,shown,title,report,choose,leave}}>
    <div ref={root} className="section-layout" data-open={view.open || undefined} onKeyDown={event => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.target.closest('dialog,[role=dialog],.section-list')) return;
      event.preventDefault();
      leave();
    }}>
      <nav ref={list} className="section-list" aria-label={title+' sections'}>
        {here.map(({id,page:_page,node:_node,name,title,who,group,...row},i) => <div className="contents" key={id}>
          {group && group !== here[i-1]?.group && <h3>{group}</h3>}
          <SectionRow as="button" type="button" short {...row} who={who} title={!who || group === who ? capital(title) : lowerFirst(title)} whoShown={group !== who}
            data-section-row={name} aria-current={shown[page] === id || undefined} onClick={() => choose(id)}/>
        </div>)}
      </nav>
      {children}
    </div>
  </ListContext.Provider>;
}

// One section. It stays mounted while another is open, so unfinished entries are kept.
// `fields` arranges entry boxes in two columns where they fit.
export function ListSection({title, heading = title, who, group = who ?? '', description, owner, reviewOwner, fields, className = '', children, ...row}) {
  const ref = useRef(null);
  const {rows, shown, title:page, report, choose, leave} = useContext(ListContext);
  // Leave the person's name out, because it can change while the section is open.
  const id = ['section', owner, ...title.split(' ')].filter(Boolean).join('-');
  const name = label({who, title});
  const summary = {name,title:heading,who,group,owner,...row};
  const key = JSON.stringify(summary);
  useLayoutEffect(() => {
    report(id, {...JSON.parse(key), node:ref.current, page:ref.current.closest('[data-settings-page]').dataset.settingsPage});
  }, [id, key, report]);
  useLayoutEffect(() => () => report(id), [id, report]);
  const at = rows.findIndex(item => item.id === id);
  const near = step => rows[at + step]?.page === rows[at]?.page && rows[at + step];
  const [previous, next] = [near(-1), near(1)];
  // Name the person only when the step moves to someone else.
  const step = to => !to.who ? to.title : to.who === who ? capital(to.title) : to.who + ', ' + lowerFirst(to.title);
  return <section id={id} ref={ref} data-settings-title={name} data-search-owner={owner} data-review-owner={reviewOwner}
    className={'list-section ' + className} hidden={shown[rows[at]?.page] !== id} aria-labelledby={id+'-title'}>
    <button type="button" className="text-action section-back" onClick={leave}>Back to all {page} sections</button>
    <div className="section-heading">
      <h3 id={id+'-title'} tabIndex={-1}>{label({who, title:heading})}</h3>
      {row.check && <span className="section-check">{row.check}</span>}
      <SectionValue {...row} owner={owner}/>
    </div>
    {description && <p>{description}</p>}
    <SectionIssues title={name} section={row.section} owner={owner}/>
    <div className={fields ? 'section-body' : 'section-content'}>{children}</div>
    {(previous || next) && <div className="section-steps">
      {previous && <button type="button" className="text-action" onClick={() => choose(previous.id)}>Previous: {step(previous)}</button>}
      {next && <button type="button" className="text-action" onClick={() => choose(next.id)}>Next: {step(next)}</button>}
    </div>}
  </section>;
}
