import { STOCKS } from '../data/stocks.js';

// Central state store — one entry per symbol
export const state = {};

STOCKS.forEach(s => {
  state[s.sym] = {
    name:          s.name,
    price:         null,
    open:          null,
    prevClose:     null,
    lastSize:      null,
    lastTime:      null,
    history:       [],      // { t: ms, p: price }[]
    activityScore: 0,
    hi52:          null,
    lo52:          null,
    status:        'loading', // 'loading' | 'loaded' | 'live' | 'error'
    lastUpdated:   null,      // Date.now() timestamp of last price update
  };
});

export function getChgPct(sym) {
  const st = state[sym];
  if (!st || !st.price || !st.prevClose) return 0;
  return (st.price - st.prevClose) / st.prevClose * 100;
}

export function getChgAbs(sym) {
  const st = state[sym];
  if (!st || !st.price || !st.prevClose) return 0;
  return st.price - st.prevClose;
}

export function isStale(sym) {
  const st = state[sym];
  if (!st || !st.lastUpdated) return false;
  return Date.now() - st.lastUpdated > 30_000;
}
