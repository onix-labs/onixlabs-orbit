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
| `npm run test:e2e` | Builds and drives the real app with Playwright in a Linux container, on a virtual display, so no window opens on screen. Needs Docker running. Arguments after `--` go to Playwright: `npm run test:e2e -- e2e/mail.e2e.ts -g invitation` |
| `npm run test:e2e:local` | The same on this computer: Orbit's windows open on screen and take the focus |
| `npm run capture:screens` | Screenshots of every screen, light and dark, into `test-results/shots/` (in the container) |
| `npm run package` | Builds an unsigned `.dmg` and `.zip` into `release/`, one download for Apple-chip and Intel Macs. CI builds the same on every push and keeps them as the `orbit-macos` artifact |

The same commands are in the Run dropdown in Studio.

The container keeps its own `node_modules` in a Docker volume (Electron is installed for Linux
there), reinstalled only when `package-lock.json` changes; it runs with `CI=true` (one retry) and
`ORBIT_FAKE_AI=1` (an echo AI provider, so the assistant needs no real service). Each test starts
Orbit with its own throwaway data folder and, where it needs web pages, its own local web server.
