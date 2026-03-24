import { STOCKS } from '../data/stocks.js';
import { state, getChgPct } from './state.js';
import { renderTable } from './table.js';

// ─── State ────────────────────────────────────────────────────────────────────
let activeFilter = 'all';
let sortKey      = 'chgPct';
let sortDir      = -1;           // -1 = descending, 1 = ascending

// Render callback wired up by main.js
let _onSelect = null;
export function setOnSelect(fn) { _onSelect = fn; }

// ─── Throttle / dirty flag ────────────────────────────────────────────────────
let _filtersDirty    = false;
let _throttleTimer   = null;
const THROTTLE_MS    = 500;

/**
 * Mark state dirty. Called by api.js on each WS trade.
 * Triggers a render at most once per THROTTLE_MS.
 */
export function markFiltersDirty() {
  _filtersDirty = true;
  if (!_throttleTimer) {
    _throttleTimer = setTimeout(() => {
      _throttleTimer = null;
      if (_filtersDirty) {
        _filtersDirty = false;
        applyFiltersAndSort();
      }
    }, THROTTLE_MS);
  }
}

// ─── Debounced search input ───────────────────────────────────────────────────
let _searchDebounce = null;
const DEBOUNCE_MS   = 150;

export function initSearchDebounce() {
  const input = document.getElementById('search-input');
  if (!input) return;
  input.addEventListener('input', () => {
    clearTimeout(_searchDebounce);
    _searchDebounce = setTimeout(applyFiltersAndSort, DEBOUNCE_MS);
  });
}

// ─── Filter pills ─────────────────────────────────────────────────────────────
export function setFilter(f, btn) {
  activeFilter = f;
  document.querySelectorAll('.pill').forEach(p => { p.className = 'pill'; });
  if (btn) {
    if (f === 'gainers')  btn.className = 'pill active-green';
    else if (f === 'losers') btn.className = 'pill active-red';
    else                  btn.className = 'pill active';
  }
  applyFiltersAndSort();
}

// ─── Sort controls ────────────────────────────────────────────────────────────
export function setSort(key) {
  if (sortKey === key) { sortDir *= -1; } else { sortKey = key; sortDir = -1; }
  const select = document.getElementById('sort-select');
  if (select) select.value = key;
  _updateSortUI();
  applyFiltersAndSort();
}

export function toggleSortDir() {
  sortDir *= -1;
  _updateSortUI();
  applyFiltersAndSort();
}

export function initSortSelect() {
  const select = document.getElementById('sort-select');
  if (!select) return;
  select.addEventListener('change', () => {
    sortKey = select.value;
    applyFiltersAndSort();
  });
}

function _updateSortUI() {
  const btn = document.getElementById('sort-dir-btn');
  if (btn) btn.textContent = sortDir === -1 ? '↓' : '↑';

  // Highlight active column header
  ['sym', 'price', 'chgAbs', 'chgPct', 'lastSize'].forEach(k => {
    const th = document.getElementById(`th-${k}`);
    if (th) th.classList.toggle('sort-active', k === sortKey);
  });
}

// ─── Core filter + sort + render ─────────────────────────────────────────────
export function applyFiltersAndSort() {
  const search = (document.getElementById('search-input')?.value || '').trim().toUpperCase();

  // Determine "hot" set (top 8 by activityScore)
  const hotSet = new Set(
    [...STOCKS]
      .sort((a, b) => (state[b.sym].activityScore || 0) - (state[a.sym].activityScore || 0))
      .slice(0, 8)
      .map(s => s.sym)
  );

  let list = STOCKS.filter(({ sym, name }) => {
    const st    = state[sym];
    const pct   = getChgPct(sym);

    // Search
    if (search && !sym.includes(search) && !name.toUpperCase().includes(search)) return false;

    // Filter pills
    switch (activeFilter) {
      case 'gainers':  if (pct <= 0)  return false; break;
      case 'losers':   if (pct >= 0)  return false; break;
      case 'hot':      if (!hotSet.has(sym)) return false; break;
      case 'near52h':
        if (!st.price || !st.hi52) return false;
        if ((st.hi52 - st.price) / st.hi52 > 0.05) return false;
        break;
      case 'big_move': if (Math.abs(pct) <= 2) return false; break;
    }
    return true;
  });

  // Sort
  list.sort((a, b) => {
    const stA = state[a.sym];
    const stB = state[b.sym];
    let vA, vB;

    switch (sortKey) {
      case 'sym':           vA = a.sym;                    vB = b.sym;                    break;
      case 'price':         vA = stA.price || 0;           vB = stB.price || 0;           break;
      case 'chgPct':        vA = getChgPct(a.sym);         vB = getChgPct(b.sym);         break;
      case 'chgAbs':        vA = stA.price - (stA.prevClose || stA.price);
                            vB = stB.price - (stB.prevClose || stB.price);                break;
      case 'lastSize':      vA = stA.lastSize || 0;        vB = stB.lastSize || 0;        break;
      case 'activityScore': vA = stA.activityScore || 0;   vB = stB.activityScore || 0;  break;
      default:              vA = 0; vB = 0;
    }

    if (vA < vB) return sortDir;
    if (vA > vB) return -sortDir;
    return 0;
  });

  renderTable(list, _onSelect);
  _updateSortUI();
}
