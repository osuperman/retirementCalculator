// Exercise real navigation disclosures, including after a reload or viewport change.
async function openPlannerPage(page, name, group) {
  const sidebar = page.locator('#planner-sidebar');
  await sidebar.waitFor();
  const trigger = sidebar.locator('.planner-menu-toggle');
  if (await trigger.isVisible() && await trigger.getAttribute('aria-expanded') === 'false') await trigger.click();
  if (group) {
    const heading = sidebar.getByRole('button', {name:group, exact:true});
    if (await heading.getAttribute('aria-expanded') === 'false') await heading.click();
  }
  await sidebar.getByRole('button', {name, exact:true}).click();
}

async function openPageSection(page, name) {
  const sections = page.getByRole('navigation', {name:'On this page'});
  const trigger = sections.getByRole('button', {name:'On this page', exact:true});
  if (await trigger.getAttribute('aria-expanded') === 'false') await trigger.click();
  await sections.getByRole('button', {name, exact:true}).click();
}

// Open a closed section, such as one on Summary, by its class.
async function openFold(page, fold) {
  const section = page.locator(fold);
  await section.waitFor();
  if (!await section.evaluate(node => node.open)) await section.locator(':scope > summary').click();
  return section;
}

// Choose a section beside its list on an Edit my plan page. On a phone the list and
// the section take turns, so go back to the list first.
async function openSection(page, title) {
  const back = page.locator('.section-back:visible');
  if (await back.count()) await back.click();
  await page.locator(`[data-section-row="${title}"]`).click();
  const section = page.locator(`[data-settings-title="${title}"]`);
  await section.waitFor();
  return section;
}

module.exports = {openPlannerPage, openPageSection, openFold, openSection};
