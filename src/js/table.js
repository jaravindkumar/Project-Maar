import { state, getChgPct, getChgAbs, isStale } from './state.js';
import { drawSparkline } from './chart.js';

// Tracks which symbol is currently row-selected
let selectedSym = null;

export function getSelectedSym() { return selectedSym; }

/**
 * Full table render from a sorted/filtered stock list.
 * @param {Array<{sym:string, name:string}>} stocks
 * @param {function(sym:string):void} onSelect  – called when a row is clicked
 */
export function renderTable(stocks, onSelect) {
  const tbody = document.getElementById('stock-tbody');
  const empty = document.getElementById('empty-state');
  if (!tbody) return;

  if (stocks.length === 0) {
    tbody.innerHTML = '';
    if (empty) empty.style.display = 'block';
    document.getElementById('result-count').textContent = '0 stocks';
    return;
  }

  if (empty) empty.style.display = 'none';
  document.getElementById('result-count').textContent = `${stocks.length} stock${stocks.length !== 1 ? 's' : ''}`;

  tbody.innerHTML = stocks.map(({ sym }) => rowHTML(sym)).join('');

  // Draw sparklines and attach click handlers
  stocks.forEach(({ sym }) => {
    const canvas = document.getElementById(`spark-${sym}`);
    if (canvas) {
      const st = state[sym];
      drawSparkline(canvas, st.history, st.prevClose);
    }

    const row = document.getElementById(`row-${sym}`);
    if (row) {
      row.addEventListener('click', () => {
        // Deselect old
        if (selectedSym) {
          const old = document.getElementById(`row-${selectedSym}`);
          if (old) old.classList.remove('selected');
        }
        selectedSym = sym;
        row.classList.add('selected');
        onSelect?.(sym);
      });

      // Restore selected style after re-render
      if (sym === selectedSym) row.classList.add('selected');
    }
  });
}

/**
 * In-place update of a single row's dynamic cells (no full re-render).
 * Assumes the row already exists in the DOM.
 */
export function updateRow(sym) {
  const st = state[sym];
  if (!st) return;

  const row = document.getElementById(`row-${sym}`);
  if (!row) return;

  const stale   = isStale(sym);
  const pct     = getChgPct(sym);
  const abs     = getChgAbs(sym);
  const isError = st.status === 'error';

  const priceEl  = row.querySelector('.price-cell');
  const chgAbsEl = row.querySelector('.chg-abs-cell');
  const chgPctEl = row.querySelector('.chg-pct-cell');
  const volEl    = row.querySelector('.vol-cell');
  const timeEl   = row.querySelector('.time-cell');

  const colour = stale ? 'var(--text-dim)' : (pct >= 0 ? 'var(--green)' : 'var(--red)');

  if (priceEl) {
    priceEl.textContent  = isError || !st.price ? 'N/A' : `$${st.price.toFixed(2)}`;
    priceEl.style.color  = stale ? 'var(--text-dim)' : '#fff';
  }
  if (chgAbsEl) {
    chgAbsEl.textContent = isError || !st.prevClose ? 'N/A' : formatChgAbs(abs);
    chgAbsEl.style.color = colour;
  }
  if (chgPctEl) {
    chgPctEl.textContent = isError || !st.prevClose ? 'N/A' : formatChgPct(pct);
    chgPctEl.style.color = colour;
  }
  if (volEl) {
    volEl.textContent = st.lastSize != null ? formatVolume(st.lastSize) : '—';
  }
  if (timeEl) {
    timeEl.textContent  = st.lastUpdated ? formatTime(st.lastUpdated) : '—';
    timeEl.style.color  = stale ? 'var(--text-dim)' : 'var(--muted)';
    timeEl.title        = stale ? 'STALE — no update for >30s' : '';
  }

  // Redraw sparkline
  const canvas = document.getElementById(`spark-${sym}`);
  if (canvas) drawSparkline(canvas, st.history, st.prevClose);
}

/**
 * Flash a table row green or red on a price tick.
 */
export function flashRow(sym, direction) {
  const row = document.getElementById(`row-${sym}`);
  if (!row) return;
  const cls = direction === 'green' ? 'flash-green' : 'flash-red';
  row.classList.add(cls);
  setTimeout(() => row.classList.remove(cls), 400);
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function rowHTML(sym) {
  const st      = state[sym];
  const pct     = getChgPct(sym);
  const abs     = getChgAbs(sym);
  const stale   = isStale(sym);
  const isError = st.status === 'error';
  const colour  = stale ? 'var(--text-dim)' : (pct >= 0 ? 'var(--green)' : 'var(--red)');

  const priceStr  = isError || !st.price     ? 'N/A' : `$${st.price.toFixed(2)}`;
  const chgAbsStr = isError || !st.prevClose ? 'N/A' : formatChgAbs(abs);
  const chgPctStr = isError || !st.prevClose ? 'N/A' : formatChgPct(pct);
  const volStr    = st.lastSize != null       ? formatVolume(st.lastSize) : '—';
  const timeStr   = st.lastUpdated            ? formatTime(st.lastUpdated) : '—';

  return `
    <tr id="row-${sym}">
      <td class="sym-cell">${sym}</td>
      <td class="name-cell" title="${st.name}">${st.name}</td>
      <td class="price-cell" style="color:${stale ? 'var(--text-dim)' : '#fff'}">${priceStr}</td>
      <td class="chg-abs-cell" style="color:${colour}">${chgAbsStr}</td>
      <td class="chg-pct-cell" style="color:${colour}">${chgPctStr}</td>
      <td class="vol-cell">${volStr}</td>
      <td class="time-cell" style="color:${stale ? 'var(--text-dim)' : 'var(--muted)'}" title="${stale ? 'STALE — no update for >30s' : ''}">${timeStr}</td>
      <td><canvas id="spark-${sym}" class="spark" width="80" height="28"></canvas></td>
    </tr>`;
}

function formatChgAbs(v) {
  const sign = v >= 0 ? '+' : '';
  return sign + '$' + Math.abs(v).toFixed(2);
}

function formatChgPct(v) {
  const sign = v >= 0 ? '+' : '';
  return sign + v.toFixed(2) + '%';
}

function formatVolume(v) {
  if (v >= 1_000_000) return (v / 1_000_000).toFixed(1) + 'M';
  if (v >= 1_000)     return (v / 1_000).toFixed(1) + 'K';
  return String(v);
}

function formatTime(ms) {
  return new Date(ms).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
