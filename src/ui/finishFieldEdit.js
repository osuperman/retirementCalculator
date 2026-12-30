// A mouse press blurs the old field before the next control gets its click.
// Keep feedback and newly inserted rows in place until the browser has picked
// the release target. Commit on mouseup, before the click handler (e.g. Save).
// Keyboard navigation and native select pickers need no delay.
export function finishFieldEdit(commit) {
  if (!document.documentElement.matches(':active') || document.querySelector('select:active')) {
    commit();
    return;
  }
  const controller = new AbortController();
  const finish = () => {
    controller.abort();
    commit();
  };
  // A drag, cancellation or leaving the window can swallow the release.
  for (const type of ['mouseup','pointercancel','dragstart','keydown','pointerdown','click']) {
    window.addEventListener(type,finish,{capture:true,signal:controller.signal});
  }
  window.addEventListener('blur',finish,{signal:controller.signal});
}

// On phones the scroll controls return when typing ends. Don't let them
// cover the tapped control or displace a sticky action during the press.
export function keepTypingLayout({target}) {
  if (!target.matches('input:read-write, textarea:read-write') || !document.documentElement.matches(':active')) return;
  target.toggleAttribute('data-ending-edit',true);
  finishFieldEdit(()=>target.removeAttribute('data-ending-edit'));
}
