// Use the same measured sticky stack for jumps, keyboard navigation and the menu.
export const workspaceScrollOffset = () =>
  (parseFloat(document.querySelector('.planner-app')?.style.getPropertyValue('--workspace-header-height')) || 0) + 24;
export function scrollToWorkspaceElement(element) {
  window.scrollTo({ top: window.scrollY + element.getBoundingClientRect().top - workspaceScrollOffset() });
}
let spotlight;
export function collapseSections(root) {
  if (!root) return;
  // Only reset the destination. The trail keeps other pages mounted to preserve drafts.
  const inPage = item => !item.closest('.planner-page[hidden], [data-settings-page][hidden], .settings-view.hidden, .plan-report.hidden, dialog');
  for (const item of root.querySelectorAll('details[open]')) {
    if (inPage(item)) item.open=false;
  }
  const toggles='button:is([data-collapse-on-visit], .accounts-toggle)[aria-expanded=true]';
  for (const toggle of root.querySelectorAll(toggles)) {
    if (inPage(toggle)) toggle.click();
  }
}
export function findSection(root, title) {
  // Titles can hold a person’s name, so compare text instead of building a selector.
  return [...root.querySelectorAll('[data-settings-title]')].find(item => item.dataset.settingsTitle === title);
}
export function revealSection(element, focusInput = false) {
  if (!element) return;
  for (let parent = element; parent; parent = parent.parentElement) {
    if (parent.tagName === 'DETAILS') parent.open = true;
    // A separate screen opens from its own button, so closing it returns there.
    if (parent.tagName === 'DIALOG' && !parent.open) {
      const button = document.querySelector('[aria-controls="' + parent.id + '"]');
      button?.focus();
      button?.click();
    }
  }
  requestAnimationFrame(() => {
    if (!element.isConnected || !element.getClientRects().length) return;
    // A sticky action can already be at the bottom of the screen even when
    // its preview is far below it. Show the preview and focus the action.
    const preview=element.matches('[data-budget-apply]') && element.closest('.rb-editor')?.querySelector('[data-jump="apply-budget"]');
    // A section opens beside its list. Keep the page title in view when the section already shows.
    const section=element.matches('.list-section');
    const {top}=element.getBoundingClientRect();
    const screen=element.closest('dialog');
    if (!screen && (!section || top<workspaceScrollOffset()-24 || top>window.innerHeight/2)) scrollToWorkspaceElement(preview || element);
    spotlight?.cancel();
    const editable='input:not([type=hidden]):enabled, select:enabled, textarea:enabled';
    // A help icon sits before its field. It is never where a link should land.
    const action=':not(.help-mark)';
    const target = section ? element.querySelector('.section-heading > h3') :
      element.matches('button:enabled, [data-month-topic]') ? element :
      focusInput ? (element.matches(editable) ? element :
      element.querySelector('input[data-needs-review=true]:enabled, select[data-needs-review=true]:enabled') ??
      element.querySelector(editable) ?? element.querySelector(`button${action}:enabled, summary`))
      : element.querySelector(':scope > button, :scope > summary') ?? element.querySelector(`h3[tabindex], button${action}, input`);
    target?.focus({ preventScroll: true });
    if (screen) (target || element).scrollIntoView({ block: 'center' });
    // The field's own focus ring already marks the spot.
    if (target?.matches(':focus-visible')) return;
    // Tint the title with a green edge, then fade. A lone button is too small to mark, so tint its row or notice.
    const title = element.matches('button') ? element.closest('.notice') ?? element.parentElement :
      element.querySelector(':scope > summary, h3, h4, h5') ?? element;
    const mark = {
      backgroundColor: 'var(--positive-bg)',
      boxShadow: '8px 0 var(--positive-bg), -8px 0 var(--positive-bg), -12px 0 var(--interactive)',
      // Windows high contrast removes tints and shadows, so it keeps an outline.
      ...matchMedia('(forced-colors: active)').matches && { outline: '2px solid' },
    };
    spotlight = title.animate([{}, { ...mark, offset: .08 }, { ...mark, offset: .6 }, {}], 3000);
  });
}
