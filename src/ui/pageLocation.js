import { useLayoutEffect, useState } from 'react';
import { findPageAnchor, pageAnchorStart, pageLinks } from './pageLinks.js';
import { workspaceScrollOffset } from './revealSection.js';

// A short final section may never reach the reading line. Prefer an explicit
// jump among closely spaced headings, but let scrolling take over in either direction.
export function readingSection(markers, { start, height, scroll, end }) {
  const line = start + Math.min(144, Math.max(0, height - start) * .22);
  const focus = markers.findLast(item => item.focused && item.top >= start - 24
    && item.top < height && (end || scroll <= 0 || item.top <= line));
  if (focus) return focus.label;
  if (scroll <= 0) return null;
  if (end) return markers.findLast(item => item.top < height)?.label ?? null;
  // Several folded settings can fit in the same band. Keep the first
  // readable heading until it moves under the fixed controls.
  const heading = markers.find(item => item.top >= start - 24 && item.top <= line);
  if (heading) return heading.label;
  return markers.findLast(item => item.top <= line && (!item.nested || item.bottom > line))?.label ?? null;
}

// Only navigation controls subscribe. Reading a new section should
// neither re-render the projection and charts nor create a history entry.
function createLocation() {
  let value = { section:null, view:'', available:[] };
  const listeners = new Set();
  return {
    getSnapshot: () => value,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    update(next) {
      if (value.section === next.section && value.openSection === next.openSection && value.first === next.first && value.view === next.view && value.scrolled === next.scrolled &&
          value.available.length === next.available.length && next.available.every((a,i) => a === value.available[i])) return;
      value = next;
      listeners.forEach(listener => listener());
    },
  };
}

function pageTargets(root, active, links) {
  if (active === 'settings') {
    return [...root.querySelectorAll('[data-settings-page]:not([hidden]) [data-settings-title]')]
      .filter(node => !node.parentElement.closest('[data-settings-title]'))
      .map(node => ({ node, label:node.dataset.settingsTitle }));
  }
  const targets = links.filter(link => link.anchor).map(link => ({ ...link, node:findPageAnchor(link.anchor) }))
    .filter(item => item.node);
  return targets.map(item => ({ ...item, nested:targets.some(other => other.node !== item.node && other.node.contains(item.node)) }));
}

export function usePageLocation(enabled, active, page) {
  const [location] = useState(createLocation);
  useLayoutEffect(() => {
    if (!enabled) return;
    const root = document.querySelector('.workspace-content');
    if (!root) return;
    const links = pageLinks[active] || [];
    let targets, available, view, frame;
    function measure() {
      frame = null;
      if (!targets) {
        targets = pageTargets(root, active, links);
        available = targets.filter(item => item.conditional).map(item => item.anchor);
        view = root.querySelector('.planner-page:not([hidden]) [data-page-view]')?.dataset.pageView || '';
      }
      const markers = [];
      const expanded=[];
      for (const { node, label, nested } of targets) {
        if (node.parentElement.closest('details:not([open])')) continue;
        const { top, bottom, height } = pageAnchorStart(node).getBoundingClientRect();
        if (!height) continue;
        markers.push({ label, top, bottom, nested, focused:node.contains(document.activeElement) });
        if (active==='settings' && (node.open || node.querySelector(':scope > [data-section-toggle][aria-expanded=true]'))) {
          const month=node.querySelector('[data-budget-month][aria-expanded=true]');
          expanded.push({label,detail:month?.dataset.trailLocation || label});
        }
      }
      markers.sort((a,b) => a.top - b.top);
      const section = readingSection(markers, {
        start:workspaceScrollOffset(), height:window.innerHeight, scroll:window.scrollY,
        end:window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2,
      });
      // In mixed dashboards the chart's selected view owns the space above
      // the first anchor. Other pages start with their first visible heading.
      const first = !view && markers[0]?.top < window.innerHeight ? markers[0].label : null;
      const scrolled = window.scrollY > 0;
      const openSection=expanded.find(item=>item.label===section)?.detail || (expanded.length===1 && !section ? expanded[0].detail : null);
      location.update({ section:section || (scrolled ? first : null), openSection, first, view, available, scrolled });
    }
    function schedule() {
      if (frame == null) frame = requestAnimationFrame(measure);
    }
    measure();
    window.addEventListener('scroll', schedule, { passive:true });
    if (!links.some(link => link.anchor || link.mode || link.kind || link.view != null) && active !== 'settings') {
      return () => {
        window.removeEventListener('scroll', schedule);
        cancelAnimationFrame(frame);
      };
    }
    // Reuse the section nodes while scrolling. Rebuild after conditional
    // content, settings names or a worker's results change the page.
    const changes = new MutationObserver(() => { targets = null; schedule(); });
    changes.observe(root, { subtree:true, childList:true, attributeFilter:['data-page-view','data-settings-title','data-trail-location','open','hidden','aria-expanded'] });
    const sizes = new ResizeObserver(schedule);
    sizes.observe(root);
    document.querySelectorAll('.planner-header,.planner-actions,.workspace-notices,.planner-menu-toggle')
      .forEach(element => sizes.observe(element));
    window.addEventListener('resize', schedule);
    root.addEventListener('focusin', schedule);
    return () => {
      changes.disconnect();
      sizes.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      root.removeEventListener('focusin', schedule);
      cancelAnimationFrame(frame);
    };
  }, [enabled, active, page, location]);
  return location;
}
