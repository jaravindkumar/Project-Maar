import { FINNHUB_API_KEY } from '../../config.js';
import { STOCKS } from '../data/stocks.js';
import { state } from './state.js';

// ─── WebSocket with exponential-backoff reconnect ────────────────────────────
let _ws             = null;
let _reconnectDelay = 1000;    // start at 1 s, doubles each attempt, capped at 30 s
let _reconnectTimer = null;
let _callbacks      = {};

/**
 * Connect (or reconnect) to Finnhub WebSocket.
 * @param {{ onTrade, onConnectionChange, onInitialLoad }} callbacks
 */
export function connectWebSocket(callbacks = {}) {
  _callbacks = callbacks;
  _connect();
}

function _connect() {
  if (_reconnectTimer) { clearTimeout(_reconnectTimer); _reconnectTimer = null; }

  _ws = new WebSocket(`wss://ws.finnhub.io?token=${FINNHUB_API_KEY}`);

  _ws.onopen = () => {
    _reconnectDelay = 1000;          // reset backoff on successful connect
    _callbacks.onConnectionChange?.('connected');

    STOCKS.forEach(({ sym }) => {
      _ws.send(JSON.stringify({ type: 'subscribe', symbol: sym }));
    });
  };

  _ws.onmessage = (event) => {
    let msg;
    try { msg = JSON.parse(event.data); } catch { return; }

    if (msg.type !== 'trade' || !Array.isArray(msg.data)) return;

    msg.data.forEach(tick => {
      const { s: sym, p: price, v: volume, t: timestamp } = tick;
      const st = state[sym];
      if (!st) return;

      const prevPrice = st.price;

      st.price         = price;
      st.lastSize      = volume;
      st.lastTime      = timestamp;
      st.lastUpdated   = Date.now();
      st.status        = 'live';

      // Append to intraday history (cap at ~1 trading day ≈ 390 min)
      st.history.push({ t: timestamp, p: price });
      if (st.history.length > 390) st.history.shift();

      st.activityScore = (st.activityScore || 0) + volume;

      const direction = prevPrice
        ? (price > prevPrice ? 'green' : price < prevPrice ? 'red' : null)
        : null;

      _callbacks.onTrade?.({ sym, price, volume, timestamp, direction });
    });
  };

  _ws.onerror = () => {
    _callbacks.onConnectionChange?.('error');
  };

  _ws.onclose = () => {
    _callbacks.onConnectionChange?.('disconnected');
    // Exponential backoff: 1 s → 2 s → 4 s … max 30 s
    _reconnectTimer = setTimeout(() => {
      _reconnectDelay = Math.min(_reconnectDelay * 2, 30_000);
      _connect();
    }, _reconnectDelay);
  };
}

// ─── REST: initial quote + 52-week data ──────────────────────────────────────
const BASE = 'https://finnhub.io/api/v1';

/**
 * Fetch initial REST quotes for all symbols.
 * Marks symbols as 'error' on failure instead of throwing.
 */
export async function fetchInitialQuotes() {
  await Promise.allSettled(
    STOCKS.map(({ sym }) => _fetchSymbol(sym))
  );
  _callbacks.onInitialLoad?.();
}

async function _fetchSymbol(sym) {
  const st = state[sym];
  try {
    const [quoteRes, metricRes] = await Promise.all([
      fetch(`${BASE}/quote?symbol=${sym}&token=${FINNHUB_API_KEY}`),
      fetch(`${BASE}/stock/metric?symbol=${sym}&metric=all&token=${FINNHUB_API_KEY}`),
    ]);

    if (!quoteRes.ok || !metricRes.ok) throw new Error('HTTP error');

    const quote  = await quoteRes.json();
    const metric = await metricRes.json();

    if (!quote.c) throw new Error('Empty quote');

    st.price     = quote.c;
    st.open      = quote.o;
    st.prevClose = quote.pc;
    st.hi52      = metric?.metric?.['52WeekHigh'] ?? null;
    st.lo52      = metric?.metric?.['52WeekLow']  ?? null;
    st.lastUpdated = Date.now();
    st.status    = 'loaded';

    // Seed history with open and current price so sparkline has something
    if (st.open) st.history.push({ t: Date.now() - 23_400_000, p: st.open });
    st.history.push({ t: Date.now(), p: st.price });

  } catch (err) {
    st.status = 'error';
    console.warn(`[api] Failed to load ${sym}:`, err.message);
  }
}
