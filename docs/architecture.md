# Orbit architecture

_Started 20 November 2026; brought together after the parts were integrated on 21 November 2026.
Nothing described here has been run in Electron yet: it is proven by unit tests, and the end-to-end
tests are written and type-checked but not run._

## Processes and folders

| Folder | Runs in | Holds |
|---|---|---|
| `src/main/` | Electron's main process (Node) | Windows, tabs, storage, settings, secrets, logging, security, one folder per part |
| `src/preload/` | Each Orbit window, sandboxed | The typed `window.orbit` API, and nothing else |
| `src/renderer/` | Each Orbit window (Angular 22, zoneless) | The shell (`app.*`, `shell/`), shared screens (`shared/`) and one folder per part under `app/features/` |
| `src/pebble/` | Each Orbit window | Pebble: tokens, mixins, fonts and Angular building blocks |
| `src/shared/` | All three | Contracts, models and pure functions. Never imports Electron or Node |
| `src/testing/` | Renderer tests | Test helpers and jsdom stand-ins |
| `e2e/` | Playwright | Tests that drive the built app |

`main`, `preload` and the storage thread are bundled by esbuild (`scripts/build-electron.mjs`) into
`dist/electron/`. The screens are built by the Angular CLI into `dist/renderer/browser/`.

## Foundations

**Checked messaging.** Every message between a window and the main process has a contract in
`src/shared/ipc/contracts/`: a channel name and zod schemas for the request and the answer (or an
event's payload). The preload checks each request and answer; the main process (`IpcRegistry`)
refuses anything not sent by the top frame of one of Orbit's own pages (`app://orbit`, or the dev
server with `--dev-server`), checks the request, runs the handler and checks its own answer.
Answers travel as `{ ok, value }` or `{ ok: false, code, message }`; errors never carry
main-process detail to the window. Adding a message: a channel in `IpcChannel`, a contract, a
method on the part's `*Api`, its line in the preload's `create-<part>-api.ts`, and a handler.

**Storage.** SQLite (Node's `node:sqlite`) on its own worker thread (`sqlite-worker.ts`);
`WorkerDatabase` sends it requests and `Migrator` applies numbered migrations, each part in its own
range (browser and dock 100–199, mail 200–299, calendar 300–399, to-dos 400–499, notes 500–599,
assistant 600–699, downloads 700–799). Released migrations are never edited. App-wide settings
(`SettingsStore`: colour scheme, home page) are checked on every read and write and pushed to every
window; each part keeps its own settings in its own tables. Secrets (`SecretStore`) are encrypted
with the operating system's key through Electron's `safeStorage`; Orbit refuses to store one when
the computer can't encrypt.

**Security baseline.** `app.enableSandbox()`; every Orbit window comes from `WindowFactory` with
context isolation, no Node and no `<webview>`. Orbit's pages are served from `app://orbit` with a
content security policy; its windows refuse every permission, navigation away and new window;
external links go through `ExternalUrlPolicy` (HTTPS only). Web pages never run inside Orbit's own
pages, and nothing is ever written into a web page (no `executeJavaScript`). Logging hides secrets
in every line.

**Test data.** With `ORBIT_USER_DATA_DIR` set (honoured only unpackaged), `Application` points
Electron's `userData` at it and moves the Downloads folder inside it, so the end-to-end tests touch
nothing of the user's. `ORBIT_FAKE_AI=1` (also unpackaged only) swaps every AI provider for an echo, and
`ORBIT_ICLOUD_CALDAV_URL` (unpackaged only) points iCloud at a local stand-in server; the password
then goes only to that server's own origin. `ORBIT_FAKE_SCREENS=1` (unpackaged only) offers one
made-up screen to share, as the container's virtual display can't be captured.

## How the parts fit together

`Application` (`src/main/app/application.ts`) is the composition root: it opens the database,
migrates every part, then starts each part's `FeatureModule` in the order of `feature-modules.ts`:

1. **browser**, which owns the application menu and lends its sign-in windows to the dock;
2. **dock** (part of the browser);
3. **downloads**, which attaches to every web session, including those registered later;
4. **mail**, which owns sign-in and provides the account directory;
5. **calendar** and 6. **to-dos**, which read that directory;
7. **notes**;
8. **ai**, last, so every part's actions exist when agents are offered them.

A spec (`feature-modules.spec.ts`) pins this order and that no two parts share a migration version.
After start-up the log lists every part's actions and warns about a part that registered none.

Parts never import each other, in either process. What they share is in `FeatureContext`:

| Shared piece | What goes through it |
|---|---|
| `ActionRegistry` (`actions`) | Every part's actions (`<part>.<verb-noun>`, zod-checked input, an honest effect). Agents use them; so do parts handing work to each other on the user's click |
| `OrbitEvents` (`orbitEvents`) | What happened in each part, with a `subjectKey` naming the thing itself; agents wake on them |
| `WebSessions` (`webSessions`) | Every session that shows web content; registered when made, unregistered when gone (a private window closed, a docked app removed) |
| `AccountsSlot` (`accounts`) | Mail's `AccountDirectory`: connected accounts and access tokens |
| `SignInWindowsSlot` | The browser's sign-in windows, lent to the dock |
| `WindowMenusSlot` | The browser's window pop-ups, lent to the dock for its apps' menus |
| `AppMenuExtensions` (`menu`) | Items other parts add to the browser's application menu |

The actions, as registered at start:

| Part | Actions |
|---|---|
| browser | `open-tab`, `list-tabs`, `read-page`, `search-web`, `close-tab`, `add-bookmark`, `list-dock-apps`, `open-dock-app` |
| mail | `list-messages`, `search-mail`, `read-message`, `draft-reply`, `send-message`, `move-message`, `mark-read`, `flag-message`, `delete-message` |
| calendar | `list-events`, `find-free-time`, `add-event`, `book-meeting`, `update-event`, `respond-to-invitation`, `delete-event`, `import-invitation` |
| to-dos | `list-lists`, `list-todos`, `create-todo`, `update-todo`, `complete-todo`, `delete-todo` |
| notes | `list-notebooks`, `search-notes`, `read-note`, `create-note`, `update-note`, `delete-note` |

The cross-part flows:

- **Mail → browser.** Links in a message open as tabs of Orbit's browser (`browser:new-tab`, then
  the window goes to `/browser`); meeting links (Teams, Meet, Zoom) get a Join button.
- **Mail → calendar.** A message with an `.ics` invitation shows Add to calendar, Accept, Maybe and
  Decline, under a line saying answering sends a reply. Mail's `MailInvitations` reads the
  attachment and runs `calendar.import-invitation` (never duplicating a meeting an account
  calendar already has) and `calendar.respond-to-invitation`. For an invitation kept only in
  Orbit's own calendar the calendar answers with an iTIP reply, which mail sends to the organiser
  from the account the invitation came to (a `text/calendar; method=REPLY` alternative for Gmail,
  a `reply.ics` attachment through Graph). The user's click is the approval of that Send.
- **Mail → to-dos and notes.** "Create a to-do from this email" and "Save to notes" run
  `todos.create-todo` and `notes.create-note` with the subject, sender and text (`MailCopies`).
- **Browser → notes and to-dos.** The browser menu's "Save Page to Notes" and "Add Page as To-do"
  send the page's title and address, never its text (`PageHandoff`).
- **Downloads ← every session.** Downloads attach to each registered session; when a private
  window's session is unregistered its downloads leave the list (running ones are cancelled).
- **Calendar and to-dos ← accounts.** Both read mail's directory; without it the calendar offers
  Orbit's own and subscribed calendars, and to-dos only lose the Microsoft To Do link.
- **Mail and calendar → agents.** One invitation seen in mail and in the calendar asks once: both
  use its UID as the `subjectKey`, and the calendar does not announce an invitation mail imported.
- **Application menu.** The browser builds the menu from its own items and `AppMenuExtensions`,
  reserving its own shortcuts so an addition can't take one. The shell adds Settings… (⌘,) and a Go
  menu (Browser ⌃1, Mail ⌃2, Calendar ⌃3, To-dos ⌃4, Notes ⌃5, Assistant ⌃6, Downloads ⌥⌘L; ⌘1–9
  stay with tabs); mail adds File › New Message (⌥⌘N). A chosen item is sent to the focused
  window as `app:menu-command`, and the shell's `MenuCommandRouter` goes where it points
  (`targetOfMenuCommand`; New Message is `/mail?compose=new`). File › New (⌘N) is such an item
  too: the window, which knows its part, turns it into a new message, event (`/calendar?new=1`),
  to-do or note, and into a new window in the browser and anywhere with nothing to make
  (`newItemTarget`). New Window stays in the menu without a shortcut; ⌘T and ⇧⌘N are unchanged.

In the windows, features don't import each other either. The shell (`app.ts`) places the
browser's tabs (through `TitleStripSlot`), the approval tray, the downloads button and the dock
strip; anything two parts use lives in `app/shared/` (the assistant's Ask button,
`AssistantLauncher`, is there and sits in every part's header).

## The shell

A title strip the window is dragged by (the browser's tabs when the browser shows, else Orbit's
name; the approval tray's button while something waits; the downloads button), and a side strip
(Browser, Mail with its unread badge, Calendar, To-dos, Notes, Assistant; the dock's apps; Settings).
On macOS the window buttons sit at the title strip's left; the tab strip leaves them 5rem. Pop-up
and sign-in windows draw only their page. Electron's `nativeTheme.themeSource` is app-wide (no session or page can be given another
`prefers-color-scheme` short of attaching the debugger to each page), so Settings › Appearance's
"Web pages follow Orbit's theme" (on by default) sets it from Orbit's scheme, or leaves it with the
system's when off (`themeSourceFor`); Orbit's own pages apply the chosen scheme themselves
(`data-color-scheme`), and new windows are filled with its colour (`windowBackgroundFor`), so only
web pages, native menus and file dialogs follow the system then. Settings is one page of tabs: Appearance, Accounts,
Browser (home page, search engine, site permissions, clearing data), Downloads (a link to the
downloads page, which keeps its settings), Assistant (links to its own pages) and About; `?section=`
opens a tab.

## The browser

Each tab is a `WebContentsView` in a browser session (`persist:browser`, or a private window's
in-memory `orbit-private-<uuid>`), sandboxed and drawn by the main process over the page area the
window reports.

- **One window** (`BrowserWindowController`): its `TabManager`, its `PopupHost`, its lock, and
  every menu and prompt it shows over its pages. `BrowserWindows` makes one per Orbit window when
  the window first asks for its tabs, restores the last session, and keeps it saved.
- **Over-the-page pop-ups** (`src/main/popups/`, from Neo): two reusable borderless windows per
  Orbit window on the `/popup` route; content is sent, measured, then placed. Menus, dialogs,
  address suggestions and notices all go through them. A menu line may show a picture (a favicon)
  and a second button (a tab's close), as the list of tabs from the chevron at the end of the tab
  strip does; closing a tab there shows the list again. A third window, made on first use, shows
  the hovered link's address in a pill just inside the page's bottom-left corner (from Chromium's
  `update-target-url`); the pointer passes through it (`setIgnoreMouseEvents`), so it never takes a
  hover from the page. The zoom, when not 100%, is a button in the address bar that resets it: it
  must take clicks, and the address bar is the one place over the page area the page never covers.
- **Orbit's own pages** (`orbit://new-tab`, `history`, `bookmarks`, `permissions`) and error pages
  are drawn by the window in the page's place. Certificate errors can't be bypassed.
- **Identity**: Orbit's honest User-Agent and matching client hints, per-site overrides by header
  rewriting, so a form post is never re-sent as a plain load. A site can be given Orbit's,
  Chromium's (without Orbit's name), Chrome's or Safari's identity (Safari's sends no client hints).
  Orbit's built-in rules (WhatsApp gets plain Chromium) and the user's own (migration 106,
  `UserAgentRuleStore`, host or `*.domain`) are edited in Settings › Browser › Site compatibility;
  a user rule for a built-in site replaces it, and is read at every request.
- **Sign-in pop-ups**: a sized `window.open` opens a real child window keeping `window.opener`,
  under a read-only address strip (origin and padlock).
- **Screen sharing**: Chromium asks for `display-capture` before `getDisplayMedia` picks a screen,
  and that permission is the only check on `getUserMedia` with a `chromeMediaSource` (which names
  its own screen), so it is never given without asking (`ScreenShareGate`). Where macOS 15's own
  picker is used (`useSystemPicker`) the user confirms the site, then picks there; elsewhere the user
  picks a screen or window from `desktopCapturer` in Orbit's prompt, and that choice answers the
  display-media request. Every request asks; nothing is remembered. Browser, private and docked-app
  sessions all get it (`BrowserSessionSetup.applyPermissions`).
- **Pages talking back**: web pages are never trusted senders. `page-preload` answers
  `browser.read-page` from the isolated world with a random token; `passkey-guard-preload`
  declines passkey prompts so sites offer other ways in. Real passkeys wait for code signing (3.9).
- **Storage** (100–106): history, the bookmark tree, permission answers, zoom per site, the session,
  how to search (`SearchSettingsStore`), and the user's User-Agent rules.
- **Search**: the engine (DuckDuckGo, Google, Bing, Brave, Ecosia, Startpage, or a custom address
  with `%s`) is read at each search by the address bar, the page menu's "Search for" and
  `browser.search-web`. Suggestions come from the chosen engine's OpenSearch endpoint
  (`suggestionEndpoints`: DuckDuckGo, Google, Bing, Brave, Ecosia; Startpage and custom engines have
  none) in a cookie-less session, and only while the user leaves them on; with them off (and in
  private windows) nothing typed leaves the computer.
  Private windows keep nothing on disk, are never listed, read or touched by agents, and their
  session is unregistered when they close.

## The app dock

Websites docked as apps (`src/main/dock/`, migration 150) start at launch, so they count unread
items and notify before they are first shown. Each app has its own `persist:dock-<id>` session,
registered as `WebSessionKind.DockApp` and unregistered when the app is removed; docking a tab
copies the browser's cookies first. Its page runs only `dock-page-preload.js`, which replaces the
site's `Notification` and `navigator.setAppBadge` and sends one-way messages that can only be shown
or counted. `DockManager` moves an app's page into whichever window shows `/apps/:appId`, keeps it
running when its window closes, and works out unread counts (title, badge, else notifications);
the unmuted total is Orbit's own badge. ⇧⌘M switches between browser mode and app mode. An app's
right-click menu in the side strip (Reload, Go to Home Page, Open in Browser Tab, Remove from Dock…)
opens over the page in the window's pop-up, which the browser lends the dock (`WindowMenusSlot`,
as it lends its sign-in windows); the window carries the choice out, asking before removing.

## Downloads

`DownloadsModule` attaches a `DownloadManager` to every session in `WebSessions` and detaches it
when a session is unregistered. Electron sits behind small abstractions, so the manager is tested
with fakes. The history and settings are the part's own tables (700); progress is written every two
seconds with the URL chain, `ETag`, `Last-Modified` and received bytes, so a download Orbit quit or
crashed during comes back interrupted and carries on. Private-window downloads stay in memory and
leave with the window. Dangerous files are paused at once and the focused window asks. Mail
attachments are saved by mail straight to the Downloads folder: they are bytes from the mail API,
not Chromium downloads, so there is nothing for downloads to track.

## Accounts and mail

Mail owns sign-in (`src/main/accounts/`) and provides the `AccountDirectory`.

- **Sign-in**: OAuth 2.0 with PKCE in the user's own browser (`OAuthSignIn`), a one-off loopback
  server on a random port, the `state` checked. Microsoft uses the `common` authority and
  `http://localhost:<port>`; Google `http://127.0.0.1:<port>`. Client ids live in `mail_settings`;
  tokens and Google's client secret only in `secrets`. Until ONIXLabs publishes a registration
  (`builtInMicrosoftClientId` is unset), the user makes one; Settings › Accounts gives the steps.
- **iCloud** has no OAuth: Settings › Accounts asks for the Apple Account email and an
  app-specific password (`connect-icloud`). `ICloudCredentialCheck` runs CalDAV discovery (the
  principal, then the calendar home) before anything is kept; the password is then kept only in
  `secrets` (`AccountPasswordStore`) and handed out by `AccountDirectory.getPassword`. A 401 from
  iCloud marks the account as needing sign-in (`reportPasswordRefused`), so it is not sent again
  until the user enters a new one. Passwords go only over HTTPS to `*.icloud.com`
  (`mayReceiveICloudPassword`), redirects included.
- **Accounts changing**: the directory tells parts when accounts change (`onAccountsChanged`: the
  calendar syncs soon, so a new account's calendars show without a restart) and when one is removed
  (`onAccountRemoved`: the calendar deletes its calendars and events).
- **Providers** (`MailProvider`): Microsoft Graph (delta queries per folder), Gmail (labels as
  folders, history sync, raw RFC 5322 sending) and the pretend inbox (`src/shared/mail/pretend/`),
  which every fresh data folder starts with. Every response is checked with zod and mapped.
- **Cache** (200–201): recent mail per folder, bodies when opened, FTS5 search. `MailSynchronizer`
  runs about every three minutes; new unread inbox mail posts `mail.message-received`, keyed by an
  attached invitation's UID or else the message id.
- **Safe display**: HTML is sanitised with DOMPurify, every link's `href` removed (clicks open in
  Orbit's browser), remote pictures held back until allowed, and shown in
  `<iframe sandbox="allow-same-origin" srcdoc>` with its own `default-src 'none'` policy.
- **Hand-offs** (`mail/cross-part/`): invitations to the calendar, messages to to-dos and notes,
  as above.

## The calendar

`src/main/calendar/` (300+) keeps every calendar's events in SQLite, so it works offline. Instants
are stored in UTC beside the event's IANA zone, and days are worked out on the wall clock with
`Intl`. Orbit has its own RFC 5545 reader and writer and RRULE expansion. Providers: Microsoft Graph,
Google Calendar API v3 (occurrences expanded by Google, a full fetch of the window daily and
sync-token changes between, ETag `If-Match` writes), iCloud CalDAV (an app-specific password, sent
only to iCloud's hosts) and read-only webcal subscriptions. A provider may answer a fetch with
only what changed (`isIncremental`), which the sync applies without dropping anything else. Changes apply locally at once and queue in `calendar_outbox`, sent in order with the
server's ETag. `calendar.invitation-received` (keyed by UID) and `calendar.event-starting-soon` are
posted; reminders are desktop notifications with snooze. `import-invitation` writes only to
Orbit's own calendar, and importing an `.ics` file into an account calendar drops its attendees, so
nobody is invited again.

## To-dos

`src/main/todos/` (400+): Orbit's own lists in SQLite, working offline, with due days and times in
a zone, reminders (`todos.todo-due`), repeats, priorities, flags, tags and steps. A list can be
linked to one outside service: Microsoft To Do (Graph, through mail's accounts) or Apple Reminders
(through `osascript` JXA on macOS only, so nothing blocks Windows or Linux). Lists export and
import as JSON, CSV and Markdown. Alexa lists are closed to outside apps (`docs/todos-alexa.md`).

## Notes

`src/main/notes/` (500–599): Orbit's own copy of every note, exportable as plain files. `NotesService`
runs every change one at a time. Search is FTS5 with a `LIKE` fallback; `[[Title]]` links and
backlinks; revisions before each stretch of typing and each agent edit (newest 50); a 30-day trash;
images as files named by their SHA-256, reaching the editor as `data:` addresses; rendering with
`marked` and DOMPurify. Import a folder of Markdown, text or HTML, or a Notion export (.zip or
folder); export notebooks, everything, or one note as Markdown or HTML. Explicit saves post
`notes.note-saved`.

## The AI engine and the agents

`src/main/ai/` (600–699), screens at `/assistant`.

- **Providers** behind `ModelProvider`, streaming Orbit's own events: `AnthropicProvider`,
  `OpenAiCompatibleProvider` (OpenAI, Gemini's endpoint, xAI, DeepSeek, custom) and
  `OllamaModelProvider`, each over `fetch` with every chunk checked by zod. Keys live in the secret
  store and never reach a window; plain HTTP only to this computer. `PinnedOllamaInstaller` installs
  a pinned, SHA-256-checked Ollama.
- **The agent loop** offers every registered action as a tool at each run, so agents see every
  part's actions; runs each call through the approval gate, and stops at the step cap or when asked.
- **The approval gate**: per-action rules; reads default to allow, everything else to ask; anything
  that sends, deletes, books, pays or shares always asks and can't be allowed for good.
- **Untrusted content**: results of reads from mail, the browser and the calendar (invitation
  titles and notes are other people's text), and of `notes.read-note` and `notes.search-notes`
  (notes can be imported, or saved from mail and pages), are fenced with random markers. After such
  content, nothing but an allowed read runs without the user. Wake messages are fenced too.
- **Agents**, one per part. `AgentWaker` wakes each only on its own part's events: mail on
  `mail.message-received`, calendar on `calendar.invitation-received`, to-dos on `todos.todo-due`,
  notes on `notes.note-saved` (to offer the to-dos and events a note lists). The browser agent has
  no wake events on purpose: pages load all the time, so it works only when asked. Events are
  batched (30 s), wakes spaced (2 min), and a woken agent may only read and suggest.
- **Suggestions** are unique per `subjectKey`; **activity** and **usage** are logged per agent.
- **The approval tray** in the title strip shows waiting approvals from any part; its panel is
  covered by a web page on the browser part.

## Tests

Unit tests run with Vitest: the main process, preload and shared code in Node
(`vitest.main.config.mts`, with fakes for everything Electron), and the screens and Pebble through
the Angular CLI with jsdom and the in-memory `PreviewOrbitBridge`. Playwright tests (`e2e/`) drive
the built app through `OrbitApp`, each launch with its own data folder.

## House style

The Angular, Electron and TypeScript house styles apply everywhere: one export per file, explicit
types, no `any`, no `as`, Error subclasses, signals and `OnPush`, separate template and style files,
constructor injection, typed reactive forms, Pebble tokens rather than hard-coded colours, windows
through `WindowFactory`, messages through contracts. ESLint enforces most of it.
