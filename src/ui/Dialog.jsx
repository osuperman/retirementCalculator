import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import './Dialog.css';

// The one window for reading, choosing and entering. Escape closes it and the
// keyboard returns to the control that opened it. Leave Close out of a form:
// it ends with Cancel beside its main action. Set dismissible only where a
// click outside can't lose anything the person typed. With `open` false the window
// is closed and its entries stay on the page, so links and Search can still find them.
export function Dialog({title, onClose, open=true, form=false, dismissible=false, busy=false, className='', children, ...rest}) {
  const ref = useRef(null);
  const id = useId();
  // Close before React detaches the window, or the browser loses the opener.
  useLayoutEffect(() => {
    if (!open) return;
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);
  const close = () => { if (!busy) onClose(); };
  const latest = useRef(close);
  useLayoutEffect(() => { latest.current = close; });
  // Back can hide the page behind a window. Close it, or the planner stays locked.
  // Keep one listener: the browser skips one that is replaced while Back is being handled.
  useEffect(() => {
    if (!open) return;
    const back = () => latest.current();
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, [open]);
  return <dialog ref={ref} className={'app-dialog print:hidden '+className} aria-labelledby={id} {...rest}
    onCancel={event => { if (event.target !== ref.current) return; event.preventDefault(); close(); }}
    onClick={event => { if (dismissible && event.target === ref.current) close(); }}>
    <div className="dialog-heading">
      <h2 id={id}>{title}</h2>
      {!form && <button type="button" className="secondary-action" onClick={close} disabled={busy}>Close</button>}
    </div>
    <div className="dialog-body">{children}</div>
  </dialog>;
}
