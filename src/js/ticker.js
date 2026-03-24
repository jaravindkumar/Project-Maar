import { STOCKS } from '../data/stocks.js';
import { state, getChgPct } from './state.js';

/**
 * Rebuild the scrolling ticker tape from current state.
 * Called after initial load and on each WS trade update (throttled by caller).
 */
export function updateTicker() {
  const tape = document.getElementById('ticker-tape');
  if (!tape) return;

  const items = STOCKS.map(({ sym }) => {
    const st = state[sym];
    if (!st || !st.price) return '';

    const pct = getChgPct(sym);
    const sign = pct >= 0 ? '+' : '';
    const cls  = pct >= 0 ? 'pos' : 'neg';

    return `
      <span class="ticker-item">
        <span class="ticker-sym">${sym}</span>
        <span>$${st.price.toFixed(2)}</span>
        <span class="${cls}">${sign}${pct.toFixed(2)}%</span>
      </span>`;
  }).join('');

  // Duplicate for seamless infinite scroll
  tape.innerHTML = items + items;
}
