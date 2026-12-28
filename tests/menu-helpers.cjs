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

module.exports = {openPlannerPage, openPageSection};
