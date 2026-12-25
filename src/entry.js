import { isPlannerSite } from './site.js'

const site = import.meta.env.VITE_SITE_URL
if (site && !isPlannerSite(window.location, site)) {
  window.location.replace(site)
} else {
  import('./main.jsx')
}
