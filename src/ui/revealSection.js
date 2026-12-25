const workspaceScrollOffset = () => {
  const header = document.querySelector('.planner-header');
  const stickyHeader = header && ['sticky', 'fixed'].includes(getComputedStyle(header).position);
  return (stickyHeader ? header.getBoundingClientRect().height : 0)
    + (document.querySelector('.planner-actions')?.getBoundingClientRect().height || 0) + 24;
};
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
  const toggles='button:is([data-section-toggle], [data-collapse-on-visit], .accounts-toggle, .setup-toggle)[aria-expanded=true]';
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
  const ancestors = [];
  for (let parent = element; parent; parent = parent.parentElement) {
    if (parent.matches('[data-settings-title]')) ancestors.unshift(parent);
    if (parent.tagName === 'DETAILS') parent.open = true;
  }
  ancestors.forEach(parent => {
    const toggle = parent.querySelector(':scope > button[data-section-toggle]');
    if (toggle?.getAttribute('aria-expanded') === 'false') toggle.click();
  });
  requestAnimationFrame(() => {
    if (!element.isConnected || !element.getClientRects().length) return;
    scrollToWorkspaceElement(element);
    spotlight?.cancel();
    spotlight = element.animate([
      { outline: '3px solid var(--interactive)', outlineOffset: '2px' },
      { outline: '3px solid var(--interactive)', outlineOffset: '2px', offset: .7 },
      { outline: '3px solid transparent', outlineOffset: '2px' },
    ], 2500);
    const target = focusInput ? element.querySelector('input[data-needs-review=true], select[data-needs-review=true], input, select, textarea, button, summary')
      : element.querySelector(':scope > button, :scope > summary') ?? element.querySelector('h3[tabindex], button, input');
    target?.focus({ preventScroll: true });
  });
}
