import { useLayoutEffect, useRef, useState } from 'react';
import { workspaceScrollOffset } from './revealSection.js';
import './ScrollCue.css';

// A phone keyboard can move the fixed buttons up without shrinking the layout
// viewport. Only the horizontal bar and its safe-area inset take up page space.
function bottomSpace(rail) {
  if (!rail.offsetHeight || rail.offsetWidth<=rail.offsetHeight) return 0;
  return rail.offsetHeight + (parseFloat(getComputedStyle(rail).bottom) || 0);
}

// The thumb represents the visible fraction, even before the first scroll.
// Observe content resizes so unfolding a group or loading a report updates it.
export function ScrollCue({panel}) {
  const rail=useRef(null);
  const [position,setPosition]=useState('short');
  useLayoutEffect(()=>{
    const box=panel?.current;
    const target=box || window;
    const content=box?.firstElementChild || document.body;
    const viewport=box || document.documentElement;
    let frame;
    function measure() {
      frame=null;
      if (!box) {
        const space=bottomSpace(rail.current);
        document.documentElement.style.setProperty('--cue-height',(space ? space+6 : 0)+'px');
      }
      const height=viewport.clientHeight;
      const distance=viewport.scrollHeight-height;
      const offset=box ? box.scrollTop : window.scrollY;
      const visible=height-(box ? 0 : workspaceScrollOffset());
      const fraction=Math.max(0,Math.min(1,offset/Math.max(1,distance)));
      const size=Math.max(10,100*visible/Math.max(1,distance+visible));
      rail.current.style.setProperty('--thumb-size',size+'%');
      rail.current.style.setProperty('--thumb-start',fraction*(100-size)+'%');
      setPosition(!height || distance<16 ? 'short' : offset<2 ? 'start' : distance-offset<2 ? 'end' : 'middle');
    }
    function schedule() {
      if (frame==null) frame=requestAnimationFrame(measure);
    }
    const observer=new ResizeObserver(schedule);
    observer.observe(content);
    if (box) observer.observe(box);
    else observer.observe(rail.current);
    target.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule);
    measure();
    return ()=>{
      observer.disconnect();
      if (!box) document.documentElement.style.removeProperty('--cue-height');
      target.removeEventListener('scroll',schedule);
      window.removeEventListener('resize',schedule);
      cancelAnimationFrame(frame);
    };
  },[panel]);

  function move(top) {
    const box=panel?.current;
    const height=box ? box.clientHeight : window.innerHeight-workspaceScrollOffset()-bottomSpace(rail.current);
    const offset=box ? box.scrollTop : window.scrollY;
    const behavior=window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    (box || window).scrollTo({top:top ? 0 : offset+Math.max(60,height-48),behavior});
  }

  const end=position==='end';
  return <div ref={rail} className="scroll-cue" hidden={position==='short'} role="group"
    aria-label={panel?'Scroll search results':'Scroll this page'}>
    <button type="button" className="scroll-top" aria-label={panel?'Top of search results':'Back to top of page'}
      aria-disabled={position==='start'} onClick={()=>move(true)}>
      <span aria-hidden="true">↑</span> Top
    </button>
    <span className="scroll-track" aria-hidden="true"/>
    <button type="button" className="scroll-more" aria-disabled={end} onClick={()=>!end && move(false)}>
      {end ? (panel?'End of results':'End of page') : <>{panel?'More results':'Scroll down'} <span aria-hidden="true">↓</span></>}
    </button>
  </div>;
}
