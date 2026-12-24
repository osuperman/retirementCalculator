const workspaceScrollOffset = () => {
  const header = document.querySelector('.planner-header');
  const stickyHeader = header && ['sticky', 'fixed'].includes(getComputedStyle(header).position);
  return (stickyHeader ? header.getBoundingClientRect().height : 0)
    + (document.querySelector('.return-path')?.getBoundingClientRect().height || 0)
    + (document.querySelector('.save-reminder')?.getBoundingClientRect().height || 0) + 24;
};
export function scrollToWorkspaceElement(element) {
  window.scrollTo({ top: window.scrollY + element.getBoundingClientRect().top - workspaceScrollOffset() });
}
let spotlight;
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
    // Some sections keep their fields in a nested disclosure, such as Working budget.
  const inner = focusInput ? null : element.querySelector(':scope > details');
  if (inner) inner.open = true;
  requestAnimationFrame(() => {
    scrollToWorkspaceElement(inner ?? element);
        spotlight?.cancel();
    spotlight = (inner ?? element).animate([
      { outline: '3px solid var(--interactive)', outlineOffset: '2px' },
      { outline: '3px solid var(--interactive)', outlineOffset: '2px', offset: .7 },
      { outline: '3px solid transparent', outlineOffset: '2px' },
    ], 2500);
    const target = inner ? inner.querySelector('summary') : focusInput ? element.querySelector('input[data-needs-review=true], select[data-needs-review=true], input, select, textarea, button, summary')
      : element.querySelector(':scope > button, :scope > summary') ?? element.querySelector('h3[tabindex], button, input');
    target?.focus({ preventScroll: true });
  });
}
