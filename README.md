# PROJECT MAAR — Live Market Terminal

A real-time stock market terminal built with Vanilla JS, ES Modules, and the Finnhub WebSocket API. No build step required — open `index.html` in your browser.

![screenshot](./screenshot.png)

---

## Features

- **Live WebSocket prices** — real-time trade ticks streamed from Finnhub
- **Filter pills** — All · Gainers · Losers · Most Active · Near 52W High · Big Move >2%
- **Sort** — by symbol, price, % change, $ change, last size, or trade activity
- **Debounced search** — instant symbol/name filtering (150 ms debounce)
- **Heatmap** — colour-coded grid showing % change intensity across all securities
- **Live trade feed** — scrolling panel of the most recent buy/sell ticks
- **Sparklines** — per-row intraday mini-charts drawn on `<canvas>`
- **Intraday chart** — full session price chart for the selected stock
- **Stale data detection** — cells grey out when no update arrives for >30 s
- **Reconnection backoff** — WebSocket auto-reconnects (1 s → 2 s → 4 s … max 30 s)
- **Error resilience** — failed REST fetches show `N/A` rather than crashing

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/jaravindkumar/project-maar.git
cd project-maar
```

### 2. Add your Finnhub API key

Copy the example config and paste in your key:

```bash
cp config.example.js config.js
```

Edit `config.js`:

```js
export const FINNHUB_API_KEY = 'YOUR_KEY_HERE';
```

Get a free key at [finnhub.io](https://finnhub.io).

### 3. Open in browser

```bash
open index.html   # macOS
xdg-open index.html  # Linux
# or just double-click the file in your file manager
```

No build step, no `npm install`, no bundler needed.

> **Note on market hours** — live WebSocket data streams only during NYSE trading hours: **9:30 am – 4:00 pm EST, Monday–Friday**. Outside those hours the WebSocket may connect but deliver no trade ticks; REST quotes will still load the latest closing prices.

---

## Project Structure

```
project-maar/
├── index.html              # Shell HTML — no inline JS or CSS
├── config.example.js       # API key template (copy → config.js)
├── .env.example            # Reference for server-side / build-step use
├── .gitignore
├── README.md
└── src/
    ├── styles/
    │   ├── main.css        # Base styles, layout, header, ticker
    │   ├── toolbar.css     # Filter pills, search, sort controls
    │   └── table.css       # Stock table, sparklines, trade feed, heatmap
    ├── js/
    │   ├── main.js         # Entry point — wires everything together
    │   ├── api.js          # Finnhub REST + WebSocket (with backoff)
    │   ├── state.js        # Centralised stock state
    │   ├── table.js        # Table render + in-place row updates
    │   ├── chart.js        # Intraday canvas chart + sparklines
    │   ├── filters.js      # Filter pills + sort logic (debounce + throttle)
    │   ├── ticker.js       # Scrolling ticker tape
    │   ├── heatmap.js      # Heatmap grid render
    │   └── tradeFeed.js    # Live trade feed panel
    └── data/
        └── stocks.js       # Stock universe (symbols + company names)
```

---

## Tech Stack

| Layer      | Technology |
|------------|------------|
| Language   | Vanilla JavaScript (ES2022) |
| Modules    | ES Modules (`import` / `export`) |
| Graphics   | Canvas API (sparklines + intraday chart) |
| Data       | [Finnhub WebSocket API](https://finnhub.io/docs/api/websocket-trades) + REST quotes |
| Fonts      | IBM Plex Mono (Google Fonts) |
| Build tool | None — runs directly in browser |

---

## Configuration

| File               | Purpose |
|--------------------|---------|
| `config.js`        | Your Finnhub API key (gitignored) |
| `config.example.js`| Template — commit this, not `config.js` |

---

## License

MIT
