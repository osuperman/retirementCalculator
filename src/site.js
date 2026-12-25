// A convenience guard for unchanged copies, not server-side access control.
export function isPlannerSite(location, site) {
  const expected = new URL(site)
  return location.origin === expected.origin &&
    location.protocol === expected.protocol &&
    location.pathname.startsWith(expected.pathname)
}
