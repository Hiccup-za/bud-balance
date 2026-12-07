# Bud Balance

Mobile-first web app for tracking cannabis purchases, smoking sessions and spend. Local-only: no accounts, no server.

## Run locally

Requirements: [Bun](https://bun.sh)

```bash
bun install
bun run dev
```

Open the dev server URL shown in the terminal (usually `http://localhost:5173`).

Production build:

```bash
bun run build
bun run preview
```

## Data storage

All data lives in your browser **IndexedDB** database `bud-balance` on this device. Nothing is uploaded.

Each record includes:

- **Stashes** — name/strain, grams, price, cost per gram, purchase time, finished time
- **Sessions** — which stash, time, optional note
- **Active stash** — which stash you are burning through now

Times are stored as ISO timestamps and shown in **Africa/Johannesburg**.

## Backup and restore

In **You**:

- **Export backup** — full JSON backup you can re-import later
- **Export CSV** — readable spreadsheet of stashes and sessions
- **Import backup** — replaces local data with a backup file

Export before clearing site data, switching browsers, or replacing your phone. Add to Home Screen on iPhone uses the same storage as Safari for that installed app.

## Scripts

| Command | Purpose |
|--------|---------|
| `bun run lint` | ESLint |
| `bun run typecheck` | TypeScript |
| `bun run test` | Unit tests (math / projections) |
| `bun run build` | Static build in `dist/` |
| `bun run e2e` | Playwright tests (iPhone viewport) |
| `bun run screenshots` | Capture UI screenshots (needs preview on port 4173) |

## Install as PWA (iPhone)

1. Open the app in Safari
2. Share → **Add to Home Screen**
3. Icons and offline caching are provided via the web manifest and service worker

## Licence

Private project for personal use.