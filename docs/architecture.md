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

## The calendar

`src/main/calendar/` (migrations 300+). Orbit keeps every calendar's events in SQLite, so the
calendar works offline; account calendars are a cache kept in step by `CalendarSync`.

- **Time.** Instants are stored in UTC beside the event's IANA zone; dates and day boundaries are
  worked out on the wall clock with `Intl` (`src/shared/calendar/time/`), so daylight saving never
  moves a repeating 09:00 meeting. All-day events are dates, placed in the viewer's zone.
- **iCalendar** (`src/shared/calendar/ical/`, `recurrence/`): Orbit's own RFC 5545 reader and writer
  (folding, escaping, TZID, VALARM, VTIMEZONE built from `Intl`) and RRULE expansion with EXDATE and
  RECURRENCE-ID overrides.
- **Providers** (`CalendarProvider`): Microsoft Graph (`calendarView`; Graph expands series itself),
  iCloud CalDAV (RFC 6764 discovery; the password only goes to iCloud's own hosts), and read-only
  webcal/https subscriptions (`SubscriptionFeed`). Orbit's own calendars need no provider.
- **Changes** apply to Orbit's copy at once and queue in `calendar_outbox`; the sync sends them in
  order with the server's ETag, keeps the server's copy on a conflict, and retries when offline. It
  runs ten minutes apart with jitter, soon after a change, and never blocks start-up.
- **Accounts** come from mail's `AccountDirectory`; without one, the calendar logs it and offers only
  Orbit's own and subscribed calendars.
- **Events**: `calendar.invitation-received` (subjectKey = the invitation's UID, announced once, and
  not at all if mail already imported it) and `calendar.event-starting-soon`. Reminders go through
  `ReminderNotifier` (desktop notifications with snooze) and survive a restart.
- **Actions**: `list-events` and `find-free-time` (Read), `add-event` (Change; can't invite anyone),
  `book-meeting` and `respond-to-invitation` (Book), `update-event` (Change; refuses meetings with
  attendees), `delete-event` (Delete), `import-invitation` (Change; never duplicates an invitation an
  account calendar already has, and writes it only to Orbit's own calendar).

## House style

The Angular, Electron and TypeScript house styles apply everywhere: one export per file, explicit
types, no `any`, no `as`, signals and `OnPush`, separate template and style files, constructor
injection, Pebble tokens rather than hard-coded colours. ESLint enforces most of it.
