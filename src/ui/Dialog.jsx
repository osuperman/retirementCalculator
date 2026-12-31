import { useId, useLayoutEffect, useRef } from 'react';
import './Dialog.css';

// The one window for reading, choosing and entering. Escape closes it and the
// keyboard returns to the control that opened it. Leave Close out of a form:
// it ends with Cancel beside its main action. Set dismissible only where a
// click outside can't lose anything the person typed.
export function Dialog({title, onClose, form=false, dismissible=false, busy=false, className='', children, ...rest}) {
  const ref = useRef(null);
  const id = useId();
  // Close before React detaches the window, or the browser loses the opener.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const close = () => { if (!busy) onClose(); };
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
