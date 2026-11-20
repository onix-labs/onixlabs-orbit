# ONIXLabs Orbit

A free desktop browser with an app dock, email, calendar, to-dos and notes, linked by AI that works
with any provider. Built with Electron and Angular, in the Pebble design system.

- **The plan:** [docs/plan.md](docs/plan.md)
- **How it's built:** [docs/architecture.md](docs/architecture.md)

## First run

Node 24 or later. Electron must run outside an AI sandbox, and with `ELECTRON_RUN_AS_NODE` unset.

```sh
npm install          # also downloads the Electron app (install-electron)
npm start            # live-reloading screens at http://localhost:4400, inside Electron
```

If `npm install` reports that Electron failed to download, run `npx install-electron`.

## Commands

| Command | What it does |
|---|---|
| `npm start` | Runs Orbit with live-reloading screens |
| `npm run start:prod` | Builds everything and runs the built app from `app://orbit` |
| `npm run check` | Format check, lint, build, and both unit test suites |
| `npm test` | Unit tests for the screens and Pebble (Vitest through the Angular CLI) |
| `npm run test:main` | Unit tests for the main process, preload and shared contracts (Vitest in Node) |
| `npm run test:e2e` | Builds, then drives the real app with Playwright |
| `npm run package` | Builds an unsigned `.dmg` into `release/` |

The same commands are in the Run dropdown in Studio.
