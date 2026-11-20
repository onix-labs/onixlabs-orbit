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

Web pages are never part of Orbit's own pages. Each tab is a `WebContentsView` in the shared
`persist:browser` session, sandboxed with no preload, drawn by the main process over the page area
the window reports (`PageArea` → `browser:set-page-bounds`).

- `TabManager` (one per window) owns the tabs and is tested with fake pages (`PageView`).
- `resolveAddress` turns address bar input into an `http`/`https` address or a search.
- Because pages draw over everything, menus and prompts that must appear above a page will need their
  own small windows (Neo's `PopupHost`, feature 2.3).

## Accounts and mail

Mail owns sign-in (`src/main/accounts/`) and provides the `AccountDirectory` at start, so it is
listed before calendar and to-dos in `feature-modules.ts`.

- **Sign-in** is OAuth 2.0 with PKCE in the user's own browser (`OAuthSignIn`): a one-off loopback
  server on `127.0.0.1` and a random port receives the redirect, the `state` is checked, and the
  code is redeemed by `OAuthClient`. Microsoft uses the `common` authority and a redirect of
  `http://localhost:<port>` (it ignores the port of a registered `http://localhost`); Google uses
  `http://127.0.0.1:<port>`. Client ids live in `mail_settings`; tokens and Google's client secret
  only in `secrets`. Refreshes are shared between concurrent callers; a refused refresh token marks
  the account "needs sign-in". Removing an account revokes where the provider allows (Google; Microsoft
  has no revocation endpoint for public clients) and clears everything kept for it.
- **Providers** (`MailProvider`): Microsoft Graph (delta queries per folder), Gmail (labels as
  folders, history sync, raw RFC 5322 sending) and the pretend inbox (`src/shared/mail/pretend/`, also
  used by the renderer's `PreviewMail`). Every response is checked with zod DTO schemas and mapped.
- **Cache** (`MailCacheStore`, migrations 200–201): recent mail per folder, bodies when opened, and
  an FTS5 index created at start (searches fall back to `LIKE` without FTS5). `MailSynchronizer` runs
  on `SyncScheduler` about every three minutes with jitter and never twice at once. New unread inbox
  mail posts `mail.message-received`, keyed by an attached invitation's UID or else the message id.
- **Safe display**: the renderer sanitises HTML with DOMPurify in an inert document, removes every
  link's `href` (clicks open in Orbit's browser) and holds back remote pictures until allowed, then
  shows it in `<iframe sandbox="allow-same-origin" srcdoc>` with its own CSP (`default-src 'none'`).
  No scripts run in the frame; same-origin only lets Orbit catch clicks and keys. Orbit's own
  `frame-src 'none'` is unchanged: `srcdoc` documents are not fetched, so `frame-src` does not apply
  to them, and they inherit (and tighten) Orbit's policy.

## House style

The Angular, Electron and TypeScript house styles apply everywhere: one export per file, explicit
types, no `any`, no `as`, signals and `OnPush`, separate template and style files, constructor
injection, Pebble tokens rather than hard-coded colours. ESLint enforces most of it.
