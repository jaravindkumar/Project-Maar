import { fetchInitialQuotes, connectWebSocket } from './api.js';
import { applyFiltersAndSort, setFilter, setSort, toggleSortDir, setOnSelect, initSearchDebounce, initSortSelect, markFiltersDirty } from './filters.js';
import { updateRow, flashRow } from './table.js';
import { updateTicker } from './ticker.js';
import { renderHeatmap } from './heatmap.js';
import { addTrade } from './tradeFeed.js';
import { setChartSymbol, renderIntradayChart } from './chart.js';

// ─── Clock ────────────────────────────────────────────────────────────────────
function updateClock() {
  const el = document.getElementById('clock');
  if (el) {
    el.textContent = new Date().toLocaleTimeString('en-US', {
      hour12: false, timeZone: 'America/New_York',
    }) + ' EST';
  }
}
setInterval(updateClock, 1000);
updateClock();

// ─── WS status indicator ──────────────────────────────────────────────────────
function setWsStatus(status) {
  const dot   = document.getElementById('ws-dot');
  const label = document.getElementById('ws-label');
  const badge = document.getElementById('stream-badge');

  switch (status) {
    case 'connected':
      dot.className     = 'ws-dot connected';
      label.textContent = 'LIVE';
      label.style.color = 'var(--green)';
      if (badge) { badge.textContent = '● LIVE'; badge.className = 'live-badge'; }
      break;
    case 'error':
      dot.className     = 'ws-dot error';
      label.textContent = 'ERROR';
      label.style.color = 'var(--red)';
      break;
    case 'disconnected':
    default:
      dot.className     = 'ws-dot';
      label.textContent = 'RECONNECTING...';
      label.style.color = 'var(--muted)';
      if (badge) { badge.textContent = '● RECONNECTING'; badge.className = 'connecting-badge'; }
  }
}

// ─── Row-select → intraday chart ──────────────────────────────────────────────
function handleRowSelect(sym) {
  setChartSymbol(sym);
}

// ─── Heatmap click → select stock ────────────────────────────────────────────
document.getElementById('heatmap')?.addEventListener('click', e => {
  const cell = e.target.closest('.hm-cell');
  if (cell) {
    setChartSymbol(cell.dataset.sym);
    document.getElementById('chart-sym').textContent = cell.dataset.sym;
  }
});

// ─── Wire toolbar buttons (delegated; buttons reference global functions in HTML) ─
// Expose to global scope so inline onclick= attributes in index.html can call them
window.setFilter       = setFilter;
window.setSort         = setSort;
window.toggleSortDir   = toggleSortDir;
window.applyFiltersAndSort = applyFiltersAndSort;

// ─── Init ─────────────────────────────────────────────────────────────────────
async function init() {
  setOnSelect(handleRowSelect);
  initSearchDebounce();
  initSortSelect();

  // Render empty table shell immediately
  applyFiltersAndSort();
  renderHeatmap();

  // Fetch REST quotes (parallelised, with per-symbol error handling)
  await fetchInitialQuotes();

  // Full render with initial data
  applyFiltersAndSort();
  updateTicker();
  renderHeatmap();

  // Connect live WebSocket feed
  connectWebSocket({
    onConnectionChange: setWsStatus,

    onTrade({ sym, price, volume, timestamp, direction }) {
      flashRow(sym, direction);
      updateRow(sym);
      addTrade({ sym, price, volume, timestamp, direction });
      updateTicker();
      renderHeatmap();
      renderIntradayChart();   // refresh chart if this symbol is selected
      markFiltersDirty();      // throttled re-sort
    },

    onInitialLoad() {
      applyFiltersAndSort();
      updateTicker();
      renderHeatmap();
    },
  });
}

init();
