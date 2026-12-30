import { saleColor } from './homeSale.js';
import { incomeColor } from './accountPalette.js';

// Use the same symbol and color wherever an event appears. The adjacent text
// names the event, so the SVG is decorative for screen readers.
const symbols = {
  start: ['var(--ink-muted)', 'M-3-5L5 0-3 5Z'],
  end: ['var(--ink-muted)', 'M-4-4H4V4H-4Z'],
  retirement: ['var(--chart-savings)', 'M-4 6V-6M-4-5Q-2-7 1-5T6-5V1Q4 3 1 1T-4 1'],
  social: [incomeColor('ss'), 'M0-6V6M3-4H-1.5a2 2 0 0 0 0 4h3a2 2 0 0 1 0 4H-3'],
  shortfall: ['var(--negative)', 'M0-5V1M0 4v.3'],
  sale: [saleColor, 'M-6 0L0-5 6 0M-4-1V5H4V-1'],
  property: [saleColor, 'M-6 0L0-5 6 0M-4-1V5H4V-1M-1 5V1H1V5'],
  inheritance: ['var(--positive-ink)', 'M-4 0H4M0-4V4'],
  pension: [incomeColor('pension'), 'M-6-2L0-6 6-2ZM-4 0V3M0 0V3M4 0V3M-6 5H6'],
  workEnd: ['var(--ink-secondary)', 'M-6-3H6V5H-6ZM-2-3V-5H2V-3M-6 0H6M0 0V2'],
  medicare: ['var(--chart-healthcare)', 'M-2-6H2V-2H6V2H2V6H-2V2H-6V-2H-2Z'],
  care: ['var(--chart-healthcare)', 'M0 5L-5 0C-9-5-2-8 0-4C2-8 9-5 5 0Z'],
  roth: ['var(--chart-tax)', 'M-5-2H5L2-5M5 2H-5L-2 5'],
  rmd: ['var(--chart-tax)', 'M0-6V2M-3-1L0 2 3-1M-5 3V5H5V3'],
  death: ['var(--ink-secondary)', 'M-2 5V0H2V5ZM0-2Q-3-3 0-6Q3-3 0-2M-4 5H4'],
  spending: ['var(--chart-tax)', 'M-6-4H4V-1M-6-4V5H6V-1H-6M3 2h.2'],
  rentStart: [saleColor, 'M-6 0L0-5 6 0M-4-1V5H4V-1M0 1V5M-2 3H2'],
  rentEnd: [saleColor, 'M-6 0L0-5 6 0M-4-1V5H4V-1M-2 3H2'],
  mortgage: [saleColor, 'M-6 0L0-5 6 0M-4 2L-1 5 4 0'],
  move: [saleColor, 'M-6 0H6M1-5L6 0 1 5'],
  expense: ['var(--chart-tax)', 'M-4-5H4V5L2 4 0 5-2 4-4 5ZM-2-2H2M-2 1H1'],
  benefitCut: ['var(--negative)', 'M-5-4H5M0-1V5M-3 2L0 5 3 2'],
  decline: ['var(--negative)', 'M-6-4L-2 0 0-2 5 4M5 0V4H1'],
};

export function milestoneColor(type) {
  return symbols[type]?.[0] ?? 'var(--ink-secondary)';
}

export function milestonePath(type) {
  return symbols[type]?.[1] ?? 'M-5-4H5V5H-5ZM-2-6V-3M2-6V-3M-5-1H5';
}
