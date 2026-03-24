import { STOCKS } from '../data/stocks.js';
import { state, getChgPct } from './state.js';

/**
 * Re-render the sector heatmap grid.
 * Cell colour intensity is proportional to % change.
 */
export function renderHeatmap() {
  const el = document.getElementById('heatmap');
  if (!el) return;

  el.innerHTML = STOCKS.map(({ sym }) => {
    const st  = state[sym];
    const pct = getChgPct(sym);

    const intensity = Math.min(Math.abs(pct) / 5, 1); // max intensity at ±5 %
    let bg;
    if (!st?.price) {
      bg = '#1c2a38';
    } else if (pct >= 0) {
      const alpha = Math.round(intensity * 220).toString(16).padStart(2, '0');
      bg = `#00e676${alpha}`;
    } else {
      const alpha = Math.round(intensity * 220).toString(16).padStart(2, '0');
      bg = `#ff1744${alpha}`;
    }

    const sign   = pct >= 0 ? '+' : '';
    const pctStr = st?.price ? `${sign}${pct.toFixed(2)}%` : 'N/A';

    return `
      <div class="hm-cell" style="background:${bg}" data-sym="${sym}" title="${sym}">
        <span class="hm-sym">${sym}</span>
        <span class="hm-chg">${pctStr}</span>
      </div>`;
  }).join('');
}
