import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import './HelpTip.css';

const GAP=10, EDGE=12;
let closeOpen=null;

/* One quiet “i” beside a word people may not know. Pointing at it, tabbing to it
   or tapping it shows a sentence or two. A click keeps it open. Escape, a click
   elsewhere or a second click closes it. Keep steps, limits and warnings on the page. */
export function HelpTip({about,children}) {
  const [state,setState]=useState('closed');
  const open=state!=='closed';
  const id=useId();
  const mark=useRef(null), bubble=useRef(null), timer=useRef(0);
  const soon=(next,wait)=>{
    clearTimeout(timer.current);
    timer.current=setTimeout(()=>setState(next),wait);
  };
  const now=next=>{clearTimeout(timer.current);setState(next);};
  const peek=current=>current==='closed'?'preview':current;
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  useEffect(()=>{
    if (!open) return;
    const close=()=>{clearTimeout(timer.current);setState('closed');};
    closeOpen?.();
    closeOpen=close;
    const key=event=>{
      if (event.key!=='Escape') return;
      // Close the explanation alone, not the window or menu around it.
      event.preventDefault();
      event.stopPropagation();
      close();
    };
    const away=event=>{if (!mark.current?.parentNode.contains(event.target)) close();};
    document.addEventListener('keydown',key,true);
    document.addEventListener('pointerdown',away,true);
    return ()=>{
      if (closeOpen===close) closeOpen=null;
      document.removeEventListener('keydown',key,true);
      document.removeEventListener('pointerdown',away,true);
    };
  },[open]);
  useLayoutEffect(()=>{
    if (!open) return;
    const tip=bubble.current;
    // The top layer keeps scrolling tables and sticky bars from cutting it off.
    tip.showPopover?.();
    const place=()=>{
      const at=mark.current.getBoundingClientRect(), size=tip.getBoundingClientRect();
      const center=at.left+at.width/2, page=document.documentElement;
      const left=Math.max(EDGE,Math.min(page.clientWidth-size.width-EDGE,center-size.width/2));
      const above=at.top-size.height-GAP;
      const below=above<EDGE && page.clientHeight-at.bottom>at.top;
      tip.style.left=left+'px';
      tip.style.top=(below ? at.bottom+GAP : above)+'px';
      tip.style.setProperty('--tip-point',center-left+'px');
      tip.toggleAttribute('data-below',below);
    };
    place();
    window.addEventListener('scroll',place,true);
    window.addEventListener('resize',place);
    return ()=>{
      tip.hidePopover?.();
      window.removeEventListener('scroll',place,true);
      window.removeEventListener('resize',place);
    };
  },[open]);
  return <span className="help-tip"
    onPointerEnter={event=>{if (event.pointerType==='mouse') soon(peek,200);}}
    onPointerLeave={event=>{if (event.pointerType==='mouse') soon(current=>current==='pinned'?current:'closed',150);}}>
    <button ref={mark} type="button" className="help-mark" aria-label={'About '+about} aria-expanded={open}
      aria-describedby={id}
      onFocus={()=>now(peek)} onBlur={()=>now('closed')}
      onClick={event=>{
        // Safari leaves focus where it was, so ask for it.
        event.currentTarget.focus({preventScroll:true});
        now(current=>current==='pinned'?'closed':'pinned');
      }}>
      <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.2"/><path d="M8 7.3v4.2"/><circle className="help-dot" cx="8" cy="4.7" r="1"/></svg>
    </button>
    <span ref={bubble} id={id} role="tooltip" popover="manual" hidden={!open} className="help-bubble"
      onMouseDown={event=>event.preventDefault()}>{children}</span>
  </span>;
}

/* A word with its icon. The two stay on one line, however the words wrap. */
export function HelpWord({about,help,children}) {
  return help ? <span className="help-line"><span>{children}</span><HelpTip about={about ?? children}>{help}</HelpTip></span> : children;
}

/* A field, its label and its icon. The icon sits outside the label, so the
   field’s spoken name stays short and pressing the icon never changes an entry.
   Without an explanation this is an ordinary label around its control. */
export function HelpField({id,label,about=label,help,check,note,className='',innerRef,children,...rest}) {
  const Box=help ? 'div' : 'label';
  const name=help ? <span className="help-line"><label htmlFor={id}>{label}</label><HelpTip about={about}>{help}</HelpTip></span> : label;
  return <Box ref={innerRef} className={help ? (className+' help-field').trim() : className || undefined} {...rest}>
    {check ? <>{children}<span>{name}{note}</span></> : <>{name}{children}{note}</>}
  </Box>;
}
