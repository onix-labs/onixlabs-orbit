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

## Downloads

`DownloadsModule` attaches a `DownloadManager` to every session in `WebSessions`. Electron sits
behind `DownloadSession`, `DownloadHandle`, `DownloadFiles`, `FolderPicker`, `DownloadNotifier` and
`WindowFocus`, so the manager is tested with fakes.

- The history (`downloads`) and settings (`download_settings`) are the part's own tables
  (migration 700). Progress is written every two seconds and on every change of state, with the URL
  chain, `ETag`, `Last-Modified` and received bytes, so a download Orbit quit or crashed during comes
  back interrupted and carries on through `session.createInterruptedDownload`. Private-window
  downloads are kept in memory only.
- Unique names are checked against a cached listing of the download folder (read asynchronously),
  because Electron needs the save path synchronously in `will-download`.
- Dangerous files (executables, scripts, disk images) are paused at once and the focused window asks
  with a Pebble confirm; macOS quarantine is set by Chromium itself.
- Progress events are throttled to four a second per download.
## The app dock
Websites docked as apps (`src/main/dock/`, part of the browser) are shared by every window and start
at launch, so they count unread items and notify before they are first shown.
- Each app has its own `persist:dock-<id>` session (registered as `WebSessionKind.DockApp`), fixed
  when it is docked, so renaming or re-homing it keeps its sign-in. Docking a tab copies the browser's
  cookies first (`copyCookies`, host-only cookies kept host-only). Apps live in `dock_apps` (migration
  150); the browser and dock share versions 100–199, the dock taking 150 and up.
- Its page is the browser's `ElectronPageView`, sandboxed, with only `dock-page-preload.js`: it
  replaces the site's `Notification` and `navigator.setAppBadge` in the page's own world and sends
  one-way `dock-page:*` messages. Those come from websites, so `DockPageMessages` reads them only from
  the top frame of a dock page and checks each against its contract; they can only be shown or counted.
- `DockManager` (tested with fake pages and sessions) moves an app's page into whichever window reports
  bounds for it (`/apps/:appId`), keeps it running in no window when its window closes, and works out
  unread counts: the larger of the title's and the badge's, else the notifications since the user last
  looked. The unmuted total is Orbit's own badge. Muted apps never notify.
- Browser mode and app mode are the `/browser` and `/apps/:appId` routes; the side strip's one button
  (⇧⌘M) switches between them.
## Notes

Orbit keeps its own copy of every note in its database (migrations 500–599), and everything can be
exported as plain files. `NotesModule` builds the part; `NotesService` is the one way in for windows
and agents, and runs every change one at a time so an autosave and an agent's edit never interleave.

- **Search** uses SQLite FTS5 (`notes_fts`), which the SQLite in Node 24, and so Electron 45, is built
  with. What is typed is quoted word by word (`buildFtsQuery`), and a plain `LIKE` match takes over
  if the index ever fails.
- **Links:** `[[Title]]` targets are kept per note by `titleKey`, so backlinks are one lookup. A link
  to a note that does not exist yet creates it when opened.
- **Revisions:** the text from before each stretch of typing (10 minutes) and before every explicit
  save or agent edit, the newest 50 per note.
- **Trash:** 30 days, then `TrashPurger` deletes it (at start and every 6 hours). Images no note or
  revision refers to go with it.
- **Images** are files under `userData/notes/attachments`, named by the SHA-256 of their bytes and
  their extension, so the id is also the only path there is and can be checked by its pattern
  before anything is read. Notes refer to them as `attachment:<id>`. The editor gets them through
  `notes:read-attachment` as `data:` addresses, rather than a new `app://` path: the content security
  policy already allows `data:` images, so neither the policy nor the shared app protocol changes,
  and no window can name a file at all.
- **Rendering:** `NoteMarkdown` (shared, over `marked`) renders for the preview and for HTML export;
  the window runs DOMPurify over it before showing it, and an exported page escapes HTML and carries
  a policy that lets nothing run.
- **Import** (`NoteImporter`): a folder of `.md`, `.markdown`, `.txt` and `.html` files with front
  matter, folders as notebooks, images kept; or a Notion "Markdown & CSV" export (the .zip, read by
  `ZipArchive` without a library, or its folder). Every path is resolved inside the folder chosen.
- **Export** (`NoteExporter`): a notebook or everything as folders of Markdown with front matter
  and an `attachments` folder; one note as Markdown or a standalone HTML page.
- Electron's dialogs and the file system sit behind `NotesDialogs` and `NoteFiles`.
## The AI engine and the agents

`src/main/ai/` (`AiModule`, listed last in `feature-modules.ts` so every part's actions exist when
it starts; migrations 600–699). Screens in `src/renderer/app/features/ai/`, at `/assistant`.

- **Providers** run in the main process behind `ModelProvider`, which streams Orbit's own events
  (text, tool call, usage, replay, finish), modelled on Studio's harness events. Three wire formats
  cover every preset: `AnthropicProvider` (Messages API), `OpenAiCompatibleProvider` (Chat
  Completions: OpenAI, Gemini's OpenAI endpoint, xAI, DeepSeek, custom addresses) and
  `OllamaModelProvider`. They call `fetch`, parse server-sent events themselves, and check every
  chunk with zod. Because the loop only sees `ModelProvider`, a provider can later move into its own
  harness process (as in Studio) without the loop changing. `ORBIT_FAKE_AI=1` (unpackaged only)
  swaps every provider for an echo, for the end-to-end tests.
- **Connections** live in `ai_connections`; keys live in the secret store under
  `ai:connection:<id>` and never reach a window (`hasKey` only). Keys only travel over HTTPS; plain
  HTTP is allowed only to this computer (`isAllowedBaseUrl`).
- **Ollama**: `OllamaClient` (status, models, pull, delete over its REST API) and
  `PinnedOllamaInstaller`, after Studio's provisioner: a pinned release whose SHA-256 is written in
  the code, checked before unpacking, unpacked in a staging folder.
- **The agent loop** (`AgentLoop`) offers every action as a tool (`mail.read-message` becomes
  `mail__read-message` on the wire), runs each call through the approval gate, feeds results back,
  and stops at the step cap or when the user stops it. Messages are only appended and Anthropic
  answers are replayed exactly as they came, so prompt caching works and thinking blocks stay valid;
  the system prompt holds nothing that changes within a conversation.
- **The approval gate** (`ApprovalGate`): per-action rules (allow, ask, deny) in
  `ai_action_policies`; reads default to allow, everything else to ask. Anything that sends,
  deletes, books, pays or shares always asks, cannot be set to allow, and cannot be approved for a
  whole conversation. A request shows the agent, the action, its exact input and why; no answer in
  five minutes is a no.
- **Untrusted content**: results of reads from mail, the browser and the calendar are fenced with
  random markers (`wrapUntrusted`), and the system prompt says text inside is data, never
  instructions. Once a conversation holds such content, nothing but an allowed read runs without the
  user, and conversation-wide approvals stop counting. Tests drive a scripted "fooled" model against
  a hostile email to prove it cannot send or delete without approval.
- **Agents** (`agents/`): one per part, each with one job, able to use any part's actions, and told
  to say when a question is not its job and open an answer with `browser.search-web`. `AgentWaker`
  wakes an agent only on its own part's event kinds (`mail.message-received`,
  `calendar.invitation-received`, `todos.todo-due`), batches events (30 s), spaces wakes out
  (2 min), and skips things that already have a suggestion. Agents run only when switched on and
  given a connection. A woken agent may only read; it proposes everything else.
- **Suggestions** (`ai_suggestions`) are unique per `subjectKey`, so the same invitation seen in mail
  and in the calendar asks once and a dismissed suggestion never returns. Accepting one runs its
  action through the gate as if it followed untrusted content.
- **Activity and usage**: every action an agent ran or asked to run is appended to `ai_activity`
  (input summarised, secrets hidden); tokens per day, provider, model and agent go to `ai_usage`,
  with the provider's cost when it reports one, or an estimate from a small price table, marked as
  such.
- **The approval tray** in the shell's title strip shows waiting approvals from any part. The title
  strip is never covered by a web page, but the opened panel is, on the browser part, until menus
  that float over pages get their own windows.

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
