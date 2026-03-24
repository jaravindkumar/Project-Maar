import { state } from './state.js';

// ─── Sparkline (inline table canvas) ────────────────────────────────────────

/**
 * Draw a mini sparkline on a canvas element.
 * @param {HTMLCanvasElement} canvas
 * @param {Array<{t:number, p:number}>} history
 * @param {number|null} prevClose  – used to colour above/below baseline
 */
export function drawSparkline(canvas, history, prevClose) {
  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  if (!history || history.length < 2) return;

  const prices = history.map(h => h.p);
  const minP = Math.min(...prices);
  const maxP = Math.max(...prices);
  const range = maxP - minP || 1;

  const toX = i => (i / (prices.length - 1)) * W;
  const toY = p => H - ((p - minP) / range) * (H - 2) - 1;

  const last = prices[prices.length - 1];
  const baseline = prevClose || prices[0];
  const colour = last >= baseline ? '#00e676' : '#ff1744';

  ctx.beginPath();
  ctx.moveTo(toX(0), toY(prices[0]));
  for (let i = 1; i < prices.length; i++) {
    ctx.lineTo(toX(i), toY(prices[i]));
  }
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Gradient fill
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, colour + '40');
  grad.addColorStop(1, colour + '00');
  ctx.lineTo(toX(prices.length - 1), H);
  ctx.lineTo(toX(0), H);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
}

// ─── Intraday main chart ─────────────────────────────────────────────────────

let currentChartSym = null;

export function setChartSymbol(sym) {
  currentChartSym = sym;
  renderIntradayChart();
}

export function renderIntradayChart() {
  const canvas = document.getElementById('main-chart');
  if (!canvas) return;

  // Size canvas to its container
  const container = canvas.parentElement;
  canvas.width  = container.clientWidth  || 260;
  canvas.height = container.clientHeight || 150;

  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  if (!currentChartSym) {
    ctx.fillStyle = '#3d5166';
    ctx.font = '10px IBM Plex Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SELECT A STOCK', W / 2, H / 2);
    return;
  }

  const st = state[currentChartSym];
  const history = st?.history || [];

  if (history.length < 2) {
    ctx.fillStyle = '#3d5166';
    ctx.font = '10px IBM Plex Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('WAITING FOR DATA…', W / 2, H / 2);
    return;
  }

  const prices = history.map(h => h.p);
  const baseline = st.prevClose || st.open || prices[0];
  const minP = Math.min(...prices, baseline);
  const maxP = Math.max(...prices, baseline);
  const range = maxP - minP || 1;

  const pad = { top: 8, bottom: 20, left: 6, right: 6 };
  const chartW = W - pad.left - pad.right;
  const chartH = H - pad.top - pad.bottom;

  const toX = i => pad.left + (i / (prices.length - 1)) * chartW;
  const toY = p => pad.top + chartH - ((p - minP) / range) * chartH;

  const last = prices[prices.length - 1];
  const colour = last >= baseline ? '#00e676' : '#ff1744';

  // Baseline (prev close) rule
  const baseY = toY(baseline);
  ctx.beginPath();
  ctx.setLineDash([3, 4]);
  ctx.moveTo(pad.left, baseY);
  ctx.lineTo(W - pad.right, baseY);
  ctx.strokeStyle = '#3d5166';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.setLineDash([]);

  // Price line
  ctx.beginPath();
  ctx.moveTo(toX(0), toY(prices[0]));
  for (let i = 1; i < prices.length; i++) {
    ctx.lineTo(toX(i), toY(prices[i]));
  }
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Area fill
  const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + chartH);
  grad.addColorStop(0, colour + '35');
  grad.addColorStop(1, colour + '00');

  ctx.beginPath();
  ctx.moveTo(toX(0), toY(prices[0]));
  for (let i = 1; i < prices.length; i++) ctx.lineTo(toX(i), toY(prices[i]));
  ctx.lineTo(toX(prices.length - 1), pad.top + chartH);
  ctx.lineTo(toX(0), pad.top + chartH);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Last price label
  const lastX = toX(prices.length - 1);
  const lastY = toY(last);
  ctx.beginPath();
  ctx.arc(lastX, lastY, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = colour;
  ctx.fill();

  ctx.fillStyle = colour;
  ctx.font = '9px IBM Plex Mono, monospace';
  ctx.textAlign = 'right';
  ctx.fillText('$' + last.toFixed(2), W - pad.right, lastY - 4);

  // Update chart-chg indicator
  const chgEl = document.getElementById('chart-chg');
  if (chgEl && st.prevClose) {
    const pct = ((last - st.prevClose) / st.prevClose * 100);
    const sign = pct >= 0 ? '+' : '';
    chgEl.textContent = sign + pct.toFixed(2) + '%';
    chgEl.style.color = pct >= 0 ? '#00e676' : '#ff1744';
  }

  // Sym label
  document.getElementById('chart-sym').textContent = currentChartSym;
}
