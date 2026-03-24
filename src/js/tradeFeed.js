const MAX_FEED_ROWS = 30;

/**
 * Add a trade to the live trade feed panel.
 * @param {{ sym: string, price: number, volume: number, timestamp: number, direction: string|null }} trade
 */
export function addTrade({ sym, price, volume, timestamp, direction }) {
  const feed = document.getElementById('trade-feed');
  if (!feed) return;

  // Remove placeholder on first trade
  const placeholder = feed.querySelector('.no-data');
  if (placeholder) placeholder.remove();

  const side = direction === 'green' ? 'buy' : 'sell';
  const timeStr = new Date(timestamp).toLocaleTimeString('en-US', {
    hour12: false,
    hour:   '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const row = document.createElement('div');
  row.className = `trade-row ${side}`;
  row.innerHTML = `
    <span class="trade-time">${timeStr}</span>
    <span class="trade-sym">${sym}</span>
    <span class="trade-price-${side}">$${price.toFixed(2)}</span>
    <span class="trade-qty">${formatVolume(volume)}</span>
  `;

  feed.prepend(row);

  // Trim excess rows
  while (feed.children.length > MAX_FEED_ROWS) {
    feed.lastChild.remove();
  }
}

function formatVolume(v) {
  if (v >= 1_000_000) return (v / 1_000_000).toFixed(1) + 'M';
  if (v >= 1_000)     return (v / 1_000).toFixed(1) + 'K';
  return String(v);
}
