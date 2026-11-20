# Orbit architecture

_Started 20 November 2026. Kept up to date as epics land._

## Processes and folders

| Folder | Runs in | Holds |
|---|---|---|
| `src/main/` | Electron's main process (Node) | Windows, tabs, storage, settings, secrets, logging, security, message handlers |
| `src/preload/` | Each Orbit window, sandboxed | The typed `window.orbit` API, and nothing else |
| `src/renderer/` | Each Orbit window (Angular 22, zoneless) | The shell and one folder per part under `app/features/` |
| `src/pebble/` | Each Orbit window | Pebble: tokens, mixins, fonts and Angular building blocks |
| `src/shared/` | All three | Contracts, models and pure functions. Never imports Electron or Node |
| `src/testing/` | Renderer tests | Test helpers and jsdom stand-ins |
| `e2e/` | Playwright | Tests that drive the built app |

`main`, `preload` and the storage thread are bundled by esbuild (`scripts/build-electron.mjs`) into
`dist/electron/`. The screens are built by the Angular CLI into `dist/renderer/browser/`.

## Checked messaging

Every message between a window and the main process has a contract in `src/shared/ipc/contracts/`:
a channel name and zod schemas for the request and the answer (or for an event's payload).

- The preload checks each request before sending it, and each answer when it arrives.
- The main process (`IpcRegistry`) refuses anything not sent by the top frame of one of Orbit's own
  pages (`app://orbit`, or the dev server when started with `--dev-server`), checks the request,
  runs the handler, and checks its own answer.
- Answers travel as `{ ok, value }` or `{ ok: false, code, message }`; errors never carry
  main-process detail to the window.
- Adding a message: add a channel to `IpcChannel`, a contract, a method on the matching `*Api`
  interface, its line in `create-renderer-api.ts`, and a handler.

## Storage

SQLite (Node's built-in `node:sqlite`) runs on its own worker thread (`sqlite-worker.ts`), so the
main process never waits on the disk. `WorkerDatabase` sends it requests; `Migrator` applies the
numbered migrations in `storage/migrations/orbit-migrations.ts`, each in its own transaction.
Released migrations are never edited.

- **Settings** (`SettingsStore`) live in the `settings` table, are checked on every read and write,
  and are pushed to every window when they change.
- **Secrets** (`SecretStore`) are encrypted with the operating system's key through Electron's
  asynchronous `safeStorage` before reaching the `secrets` table. Orbit refuses to store a secret
  when the computer can't encrypt.

## Security baseline

- `app.enableSandbox()`; every Orbit window comes from `WindowFactory` with context isolation, no
  Node, no `<webview>`.
- Orbit's own pages are served from `app://orbit` with a content security policy header, and the same
  policy in `index.html`. `resolveAppAsset` refuses any path outside the build folder.
- Orbit's windows refuse every permission, every navigation away from Orbit's own pages and every new
  window. External links go through `ExternalUrlPolicy` (HTTPS only).
- Logging hides secrets in every line (`redactSecrets`).

## The browser

Web pages are never part of Orbit's own pages. Each tab is a `WebContentsView` in a browser session
(`persist:browser`, or a private window's in-memory `orbit-private-<uuid>`), sandboxed, drawn by the
main process over the page area the window reports (`PageArea` → `browser:set-page-bounds`).

- **One window** (`src/main/browser/window/BrowserWindowController`): its `TabManager` (tabs, tested
  with fake `PageView`s), its `PopupHost`, its lock, and every menu and prompt it shows over its pages.
  `BrowserWindows` makes one per Orbit window the first time the window asks for its tabs, restores the
  last session into the windows opened at start-up, and keeps the session (`SessionRecorder`) up to date.
- **Over-the-page pop-ups** (`src/main/popups/`, ported from Neo): two reusable borderless windows per
  Orbit window, made by `WindowFactory.createPopup` with their own preload (`window.orbitPopup` only) on
  the `/popup` route. Content is sent, the pop-up measures itself and reports its size, and only then is
  it placed (`placePopup`) and shown. Menus (page, tab, browser), dialogs (permissions, bookmarks,
  clearing data), address suggestions and notices all go through it.
- **Orbit's own pages** (`orbit://new-tab`, `history`, `bookmarks`, `permissions`) and **error pages**
  are drawn by the window in the page's place while the web page is hidden; nothing is written into a
  web page and there is no `executeJavaScript`. Certificate errors can't be bypassed.
- **Identity** (`identity/UserAgentPolicy`): Orbit's honest User-Agent and matching client hints, with
  per-site overrides (WhatsApp gets plain Chromium). Requests get their page's identity by header
  rewriting, so a form post is never re-sent as a plain load (Neo's reload trick). A page's own
  `navigator.userAgent` follows once it stops loading; a link from an ordinary site straight into an
  overridden one shows the old value to that first page's scripts until it is reloaded.
- **Sign-in pop-ups**: a `window.open` with a size, or a blank window, opens as a real child window
  (`sign-in/SignInWindows`) that keeps `window.opener`, under Orbit's read-only address strip
  (`/browser/sign-in-window`: origin and padlock). Other new windows are tabs.
- **Pages talking back**: web pages are never trusted senders. Two page preloads, registered on every
  browser session, send one-way messages that `IpcRegistry.listenToPages` checks with zod:
  `page-preload` answers `browser.read-page` (it reads `innerText` in the isolated world and replies
  with the random token it was asked with; only that page's top frame is believed), and
  `passkey-guard-preload` declines passkey prompts so sites offer other ways to sign in. Real passkeys
  wait for code signing (3.9): `PasskeySupport.isAvailable` is the seam.
- **Storage** (migrations 100–104): history visits, the bookmark tree, permission answers, zoom per
  site and the session. `SitePermissionStore` keeps answers in memory too, as Chromium checks
  synchronously; private windows keep theirs in memory only.
- **Actions** for agents: `browser.open-tab`, `list-tabs`, `read-page`, `search-web`, `close-tab`,
  `add-bookmark`. Private windows are never listed, read or touched.

## House style

The Angular, Electron and TypeScript house styles apply everywhere: one export per file, explicit
types, no `any`, no `as`, signals and `OnPush`, separate template and style files, constructor
injection, Pebble tokens rather than hard-coded colours. ESLint enforces most of it.
