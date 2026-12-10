# Orbit Grid

Repair an orbital station by writing CSS Grid. The game has 48 missions covering
grid lines, spans, track sizing, named areas, auto-placement, and responsive layouts.

## Run locally

Use Node.js 20.9 or later.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) to play. The game stores your drafts and
completed missions in your browser.

## Check and build

```sh
npm run check
npm run build
```

The production build exports the game to `out/`. Serve that directory from a static
web host.
