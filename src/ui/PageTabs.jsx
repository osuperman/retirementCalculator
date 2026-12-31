import './PageTabs.css';

// Tabs that change what a page shows. One look, one place (top left of the card)
// and one keyboard pattern on every page.
export function PageTabs({id,label,tabs,value,onChange,view,className='',panel=()=>id+'-panel'}) {
  function move(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const buttons=[...event.currentTarget.children].filter(button=>!button.disabled);
    const at=buttons.indexOf(event.target);
    const next={ArrowLeft:at-1,ArrowRight:at+1,Home:0,End:buttons.length-1}[event.key];
    if (at<0 || next==null) return;
    event.preventDefault();
    const target=buttons[(next+buttons.length)%buttons.length];
    target.click();
    target.focus();
  }
  return <div role="tablist" className={'control-switch page-tabs '+className} data-page-view={view} aria-label={label} onKeyDown={move}>
    {tabs.map(([key,name,disabled=false])=><button type="button" role="tab" key={key} id={id+'-'+key} disabled={disabled}
      aria-selected={key===value} aria-controls={panel(key)} tabIndex={key===value ? 0 : -1} onClick={()=>onChange(key)}>{name}</button>)}
  </div>;
}

export function TabPanel({id,value,children}) {
  return <div role="tabpanel" id={id+'-panel'} aria-labelledby={id+'-'+value} className="page-tab-panel">{children}</div>;
}
