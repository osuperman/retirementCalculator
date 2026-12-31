import { useId, useLayoutEffect, useRef, useState } from 'react';

// Every menu that opens under a button. These are ordinary disclosures. Keep
// the next Tab stop inside the open panel and let Tab out of it dismiss the panel.
export function useHeaderMenu() {
  const root = useRef(null);
  const trigger = useRef(null);
  const panel = useRef(null);
  const id = useId();
  const [open, setOpen] = useState(false);

  useLayoutEffect(() => {
    if (!open) return;
    const dismiss = event => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    // The header wraps and changes position as the reading size increases.
    // Keep the panel inside both edges even if its trigger is near the left.
    const align = () => {
      const edge = root.current.getBoundingClientRect().right;
      const width = panel.current.offsetWidth;
      panel.current.style.right = Math.min(0,edge-width-10) + 'px';
    };
    const header = root.current.closest('header');
    const observer = new ResizeObserver(align);
    if (header) {
      align();
      observer.observe(header);
      observer.observe(panel.current);
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      observer.disconnect();
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current.focus({preventScroll:true});
  }
  function onKeyDown(event) {
    if (event.key !== 'Escape' || !open) return;
    event.preventDefault();
    event.stopPropagation();
    close();
  }
  function onClickCapture(event) {
    // Return focus before opening a dialog, so closing it restores the
    // visible trigger rather than a command inside the now hidden panel.
    // Keep the commands mounted while hidden, or this drops their click.
    if (event.target.closest('button:enabled')) close();
  }
  return {
    open,
    rootProps:{ref:root, onKeyDown},
    triggerProps:{
      ref:trigger, 'aria-expanded':open, 'aria-controls':id,
      onClick:event => {
        event.preventDefault();
        setOpen(value=>!value);
      },
    },
    panelProps:{ref:panel, id, onClickCapture},
  };
}
