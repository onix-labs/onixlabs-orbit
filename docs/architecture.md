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

`scripts/licences.mjs` gathers the licences of everything bundled into `dist/licences`, which ships in the app
(Settings › About opens it); the build fails on a package under a licence not agreed to there.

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

## Critical constraints

From Neo, and as true of Orbit:

- **Nothing draws over a web page.** Each page (a tab, a docked app) is an Electron
  `WebContentsView` laid over the window by pixel bounds, above everything the window's DOM draws:
  no `z-index` or CDK overlay reaches over it. So anything that must appear over a page (menus,
  address suggestions, prompts, notices, the hovered link's address) is drawn in a pop-up window
  (`PopupHost`), and while one of the window's own overlays is open (a Pebble dialog or popover) the
  page steps aside (`OpenOverlays`: the page area reports hidden bounds). The page area measures
  itself and sends its bounds; the main process places the page there.
- **`setBorderRadius` is round only.** A native view's corners are plain round arcs, never Pebble's
  squircle, so the page area and anything framing a page use plain round corners of the page's radius
  (`electron-page-view.ts` and `page-area.scss` are kept in step).
- **The title strip is a drag region.** The window is dragged by it, so a page never sees the pointer
  there and CSS `:hover` never matches on a drag area. Every control in it (tabs, buttons) opts out
  with `-webkit-app-region: no-drag`; anything that must react to hover has to be one of those.
- **A docked app has one page**, shown in one window at a time; the window that last showed the app
  has it.
- **Web pages are never trusted**: no Orbit preload in them, nothing written into them
  (`executeJavaScript`), and their messages only through `listenToPages` contracts. The only code
  put in a page's own world is the page preloads' fixed wrappers (the dock's notifications and
  badge, and the media player's Media Session watcher), which send nothing but plain data.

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
| mail | `list-messages`, `search-mail`, `read-message`, `show-message`, `draft-reply`, `send-message`, `move-message`, `mark-read`, `flag-message`, `delete-message`, `suggest-addresses`, `send-calendar-message` |
| calendar | `list-events`, `find-free-time`, `add-event`, `book-meeting`, `update-event`, `respond-to-invitation`, `delete-event`, `import-invitation` |
| to-dos | `list-lists`, `list-todos`, `list-due-todos`, `create-todo`, `update-todo`, `complete-todo`, `delete-todo` |
| notes | `list-notebooks`, `search-notes`, `read-note`, `create-note`, `create-note-with-pictures`, `update-note`, `delete-note` |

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
- **Calendar → mail, for meetings.** The event window's Invite people suggests, as the user types,
  the people Mail knows they have written to or heard from (`calendar:suggest-people` runs
  `mail.suggest-addresses`, as compose's address fields do). A meeting on one of Orbit's own
  calendars has no server to invite anyone, so the window asks which mail account sends its
  invitations (`calendar:list-invitation-senders`); that account becomes the organiser, and on
  each save or delete `CalendarMeetings` writes the iTIP REQUEST or CANCEL (the whole series,
  SEQUENCE counted in seconds since 2024, no alarm) and runs `mail.send-calendar-message`, which
  sends it as Gmail, IMAP and the pretend inbox send replies (a `text/calendar` alternative with the
  method) or through Graph as an `invite.ics` attachment. People taken off a meeting get a
  cancellation. Answering an invitation kept only in Orbit from the calendar sends its reply the
  same way, from the account it was sent to, with the user's note. Each send follows the user's
  Save, Delete or answer in the window; agents can't reach it (`book-meeting` refuses Orbit's own
  calendars).
- **Mail → calendar, from any message.** "New event from this message" in the reading pane goes to
  the calendar with `newEvent=1` and what the event starts with (`newEventQueryOf`): the subject as
  title, the sender as the person to invite, and notes naming the sender with a link back,
  `orbit://mail/message?account=…&message=…` (`formatMailMessageLink`). Nothing is saved until the
  user saves the event window. An event whose notes hold such a link (`findMailMessageLink`) offers
  "Open the email this came from", which goes to `/mail` with `openAccount` and `openMessage`.
  The mail agent, woken by new mail, may suggest `calendar.add-event` at a date and time a message
  names (its wake details carry the `messageLink` for the notes). The message is fenced as
  untrusted, a woken agent can only read and suggest, `add-event` takes no attendees, and accepting
  the suggestion asks for approval of its exact input even when adding events is allowed
  (`assistant-engine.spec.ts` drives this with a message hiding instructions).
- **Mail → to-dos and notes.** "Create a to-do from this email" and "Save to notes" run
  `todos.create-todo` and `notes.create-note` with the subject, sender and text (`MailCopies`).
  The to-do keeps the email as its `source` (account, message id, sender, subject, arrival).
- **To-dos → calendar.** With To-dos ticked in the calendar list (`showTodos` in the calendar's
  settings, off at first), the open to-dos due on the days shown appear among the events: in the
  all-day row, or at their time (moved to the calendar's zone), in the month and agenda too. The
  calendar reads them with `todos.list-due-todos`, completes a ticked one with
  `todos.complete-todo` and moves a dragged one with `todos.update-todo` (`CalendarTodos`), keeping
  only the id, title and due day it shows. A to-do dropped on a day of the month keeps its time; in
  the all-day row it becomes due on the day with no time; among the hours it is due then, written on
  its own zone's clock. Only drags carrying Orbit's to-do type move anything. It reads
  them again whenever the calendar is shown, as To-dos doesn't tell it of changes.
- **Browser → notes and to-dos.** "Add Page as To-do" sends the page's title and address, which the
  to-do keeps as its `source`, not as text in its notes. To notes
  (`PageHandoff`), the browser menu's "Save Page to Notes" sends the whole article: the page's
  preload pulls it out with Readability (as for reader view, but with its pictures' `http(s)`
  addresses; tiny ones, tracking pixels, left out), the browser turns it into Markdown with every
  mark escaped, so the page's text stays text, and fetches the pictures itself through the tab's
  own session (only real PNG, JPEG, GIF or WebP, never SVG; 10 MB each, 50 MB in all) for
  `notes.create-note-with-pictures` to keep as attachments. The note reads the same offline and
  nothing in it loads from the web. A page without an article keeps its link. "Save Link Only to
  Notes" keeps the link, and the page menu's "Save Selection to Notes" the selected text as a
  quote. Each note starts with the address and the date it was saved.
- **To-dos → mail and browser.** A to-do's source shows as a link in its details. A click sends
  only the to-do's id (`todos:open-source`); the main process reads the source from its own copy,
  checks it again (`todoSourceSchema`: an email of an account, or an `http`/`https` address; a
  stored source that fails is dropped on reading) and runs `mail.show-message` or
  `browser.open-tab`. Outlook and mail servers give a message a new id when it is moved, so
  `MessageLocator` finds it again by sender and arrival: among the mail kept, then with the
  account's own search.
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
`AssistantLauncher`, is there and sits in every part's header). The shell also places the
assistant's side panel (`AssistantPanel`, loaded the first time it opens) in a column beside the
part: an Ask button leaves its part and item with `AssistantPanelRequests`, the shell opens the
panel, and the panel takes the request (that agent, the item as the question's chip, and any
question the part wrote: left in the box, or sent at once in a new conversation when the part says
so, as Translate Page does). In a private window (`PrivateWindow`, read from the window's
`private=1` address as it starts) the panel is marked private, never reopens or remembers a
conversation, and the first question sent in that window waits for the user to agree that it, and
the page attached, goes to the AI service (`PrivateSharingConsent`, once per window). Conversations
it starts are private: the main process's `ConversationStore` keeps them in memory only, never in
the database and out of the list, and the window's `ChatStore` discards them (stopping a run still
answering) when the panel, the assistant's page or the window closes; any left go when Orbit quits.
A page attached there is read by `browser.read-private-page`, an internal action
(`ActionRegistry.registerInternal`) that only the attachment reader runs: agents' own actions still
never list, read or touch a private window.
The activity log still records actions a private conversation's agent took. View › Show
Assistant Panel (⌥⌘A) shows or hides it on the agent of the part showing; it never shows over the
assistant's own page. Whether it is open and its width are settings, so it comes back as left in
every window, and the browser's page (a view over the window) follows its tile's size, so nothing
is under the panel. The page and the panel share the conversation display (`ConversationView`),
each around its own `ChatStore`.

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

**Setup wizard.** A first start opens on `/setup` (`features/settings/pages/setup-page`): how Orbit
looks, importing from another browser and being the default one, accounts, and where everything is. It
reuses Settings' own components, and changes nothing unless its button is pressed. `Application` records
`isSetupDone: false` when the database is empty before its migrations run; the default is `true`, so an
Orbit already in use, or a restored backup from before the wizard, never shows it. `setupGuard` sends a
window opening on the browser there until it is finished or skipped, but not private or sign-in windows.
Settings › General opens it again. Account kinds that need the user's own app registration first (Gmail,
until ONIXLabs has one) are left out of it, with a note. Tests see it only with `ORBIT_SHOW_SETUP=1`.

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
  are drawn by the window in the page's place.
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
- **Links to other apps** (`app-links/`): the page view stops every navigation, frame navigation,
  redirect and new window to something a tab can't show. `mailto:` opens a new message in mail
  (the window gets `app:menu-command` New Message with the link; `parseMailtoUrl` in
  `src/shared/web/` drops `bcc=` and line breaks). Another app's link asks "Open Zoom?" naming the
  frame's own site, with "always" remembered per site and scheme (migration 109; cleared with site
  permissions), then goes to `shell.openExternal`. Files, scripts, Chromium's and Orbit's pages,
  network shares and links no installed app takes are refused. A link only goes anywhere after a
  real key or pointer press in that page (the preloads report trusted `pointerdown`/`keydown`),
  within 5 s, and uses the press up, from the page in front of the focused window; one question at
  a time. Docked apps borrow the same gate (`AppLinksSlot`). The preloads run in the top frame
  only (`nodeIntegrationInSubFrames` stays off), so a press inside a frame isn't seen and a link
  a frame follows needs a press in the page itself.
- **Page prompts** (`page-prompts/`, from the over-the-page pop-ups): HTTP sign-in for sites and
  proxies (`login`), `prompt()` (Electron has none; the page preload gives the top frame one that
  waits on `answerPages`, a synchronous page question), "Leave this page?" (closing a tab now asks
  the page first, `PageView.confirmClose`; a held-up reload or address is done again on Leave), "This
  page isn't responding" (Wait or Stop Page) and Orbit's "This page stopped working" screen with
  Reload after a crash. Each names who asks by host, and the page it sits on when that is another
  site; a page's own words are shown quoted, on one line and cut short; only the page in front
  asks, one prompt at a time, and from a page's third prompt the user may stop it asking
  (`PagePromptGuard`). Docked apps borrow them (`PagePromptsSlot`).
- **Certificates** (`certificates/`): a main page's certificate error shows Orbit's error page with
  the certificate (issued to and by, dates, SHA-256 fingerprint, the problem). For an unknown
  authority, a wrong name or an out-of-date certificate it offers "Continue to … (unsafe)", which
  trusts that certificate for that site until Orbit quits (a private window's choice goes with the
  window). Never for revoked, weak or pinned-against certificates, a frame's, a docked app's, or a
  site that asked for secure connections only: Electron doesn't expose Chromium's HSTS list, so
  Orbit keeps the `Strict-Transport-Security` headers ordinary windows see (migration 110, cleared
  with site data) and treats Chromium's secure-only top-level domains (`.dev`, `.app`, …) as such.
- **Full screen, PDFs and pop-out video**: a page going full screen (a video's button) fills the
  whole window and the window the screen, with a notice "Press Esc to leave full screen"; Esc (which
  Electron handles) brings the page back to its place and the window to its size. Pages run with
  `plugins` on for Chromium's PDF viewer only (`pageWebPreferences`, its spec holds the rest of
  the page's settings in place); Settings › Downloads › PDF links can make PDFs download instead
  (the tab's own PDF response is marked as an attachment; a framed PDF never is). Picture-in-picture
  works as Chromium has it.
- **Ad and tracker blocking** (`blocking/`): EasyList and EasyPrivacy (CC BY-SA, `lists/NOTICE.txt`)
  ship with Orbit, kept to their network rules (Orbit never changes pages, so element-hiding rules
  are dropped), and are matched by Ghostery's engine (`@ghostery/adblocker`, MPL-2.0) in each
  browser session's `onBeforeRequest`. The engine is built on its own thread
  (`filter-engine-worker.js`, about 370 ms) and taken in about 8 ms; a request is matched in about
  0.014 ms. Newer lists are fetched in a cookie-less session once the kept ones are four days old,
  given up on past 10 MB, and used only when they check out as the whole list; a kept copy is
  checked again before use. The page itself always loads. The shield by the address bar counts
  what was blocked and turns blocking off or on for the site (migration 112); Settings › Browser
  turns it off, or on for docked apps (off at first).
- **Default browser**: the packaged app declares `http` and `https` (`electron-builder.yml`
  `protocols`); Settings › Browser shows whether Orbit is the default and asks macOS to make it so
  (only the installed app can). Links from other apps arrive through `IncomingLinks`
  (`src/main/system/`, on `FeatureContext`): macOS's `open-url` (listened for before Orbit is
  ready, held until its window opens) and a second launch's command line. Each part takes its
  schemes (the browser `http:` and `https:`; mail can take `mailto:`, and `DefaultApps` makes Orbit
  the default for any scheme); anything else is refused and logged. The browser opens a link
  (web addresses only, no user name or password in it) as a tab of the ordinary window used last,
  else any open window (taken to the browser), else a new one; never a private window.
- **Sleeping tabs and fuller restore**: a tab not shown for a while (Settings › Browser › Tabs; an
  hour at first, or never) sleeps: its page is closed and a fresh one loads its back and forward
  list (`navigationHistory.restore`) when it is next shown. The tab showing, pinned tabs, and tabs
  playing sound, holding typed text (the page preload says once, never what) or using a camera,
  microphone or screen never sleep. Sessions keep each tab's back and forward list (web pages and
  titles only, never what the pages held), each window's closed tabs (⇧⌘T works after a restart)
  and the last ten closed windows (History › Reopen Closed Window).
- **Tab search** (⇧⌘A, Tab › Search Tabs…): a dialog in the window (the page steps aside) finds a
  tab by title or address among the window's own tabs and every ordinary window's (never another
  private window's), and shows it in its window.
- **Address bar**: typing fills in the rest of a site the user has been to or bookmarked
  (`inlineCompletion`; a private window completes from bookmarks only), selected so the next key
  replaces it and Backspace removes it; a suggestion already open in another tab switches to it;
  the field's right-click menu (drawn by the main process) has Paste and Go; and search shortcuts
  (`w cats`, editable in Settings › Browser, kept with the browser's preferences) search one site.
- **Pop-up blocking**: a new window or tab opens only after a key or pointer press in the page (a
  link with a target, a sign-in button) or on a site the user allowed (migration 113; a private
  window's are in memory); otherwise a notice says so, with "Always Allow", which opens it. Docked
  apps aren't blocked.
- **Profiles** (`profiles/`, Settings › Browser › Profiles, migration 117): each has its own session
  (`persist:browser` for the first, `persist:browser-<id>` for the others) and its own rows, marked
  `profile_id`, in every table that remembers sites: history, bookmarks, permissions, zoom, icons,
  links to other apps, secure-only sites, blocking, pop-up and cookie exceptions, and passwords. Each
  store is made for one profile (a required argument) and filters every statement by it;
  `ProfileBrowsing` bundles one profile's, and `BrowserProfiles.of` fails for an unknown profile
  rather than falling back to another. A window belongs to one profile for life, a private window to
  its opener's; requests are answered from the asking window's profile, and changes to bookmarks and
  icons go to that profile's windows only. Tabs can't move between profiles. Shared by all: Orbit's
  settings, search, layout, filter lists and the downloads list; Mail and Calendar accounts aren't
  tied to profiles. Docked apps go by the first profile, which can't be deleted. The assistant can
  see the ordinary windows of every profile. Deleting a profile closes its windows, clears its
  session, passwords and rows; its emptied folder goes at the next start. A new table that remembers
  sites needs a `profile_id` and a line in `ProfileStore`'s list and in `profile-isolation.spec.ts`.
- **Privacy** (`cookies/`, `https-first/`, Settings › Browser › Privacy, both off by default):
  "Block cookies from other sites" drops the `Cookie` header from, and `Set-Cookie` from the answer
  to, every request whose site (registrable domain, by `tldts-experimental` with private suffixes)
  isn't the tab's, except on sites the user allows from the padlock (migration 114; a private
  window can't add one). Only HTTP cookies are held back: Electron has no switch for a frame's
  `document.cookie`, so a third-party frame's script can still use its own. "Always use secure
  connections" redirects a tab's plain `http:` page to `https:` (never this computer's own
  addresses); a failed try shows "doesn't offer a secure connection" with "Continue (not secure)",
  which allows the host over `http:` until Orbit quits (a private window keeps its own). The padlock
  menu says whether the connection is secure, counts the site's cookies, and clears its cookies and
  stored data (after asking); Settings lists every site keeping cookies, each clearable. Clear
  Browsing Data can clear history from the last hour, day, week or four weeks; Electron can't clear
  cookies, cache or storage by time, so those are cleared in full and the dialog says so.
- **Passwords** (`passwords/`, `src/preload/page-passwords/`, Settings › Browser › Passwords): Orbit's
  own store, not the Keychain's item list: usernames and exact origins in SQLite (migration 115),
  each password a secret in `src/main/secrets/` (encrypted by `safeStorage` with the system keychain's
  key). The page preload, in the isolated world of the top document only, reports a sign-in form the
  user sent (counted only after a real key or pointer press, `UserActivations`) and a sign-in field
  the user clicked or tabbed into (empty, visible, one password field in its form). Main checks
  Electron's address for the page, never the page's word: the frame and the tab must show the same
  origin. "Save password?" comes once the page moves on (a navigation, or the form going away), with
  Never for This Site; private windows never save. Saved sign-ins are offered by the field only on
  their exact origin (scheme, host, port); nothing is filled until the user picks one, and then only
  into the field still focused and the visible fields of its form. Settings shows a password after
  Touch ID (Electron can't ask for the Mac's password instead, so without Touch ID passwords can be
  changed or deleted but not shown), and imports Chrome, Safari, 1Password, Bitwarden and Firefox CSV
  files. Frames, sign-in windows' fields and docked apps get no offers (no preload, or no anchor).
- **Import from another browser** (`browser-import/`, Settings › Browser, and once on the new tab
  page): finds Chrome, Edge, Brave, Arc, Vivaldi, Chromium and Firefox profiles in
  `~/Library/Application Support` (named as the browser names them) and imports bookmarks (into an
  "Imported from …" folder, leaving out addresses Orbit has) and the newest 50,000 visits. Databases
  are read from a copy in a temporary folder (with their write-ahead log), with extensions off,
  `trusted_schema` off and `query_only` on, so the other browser's files are never opened or
  changed and may be in use; every row is checked (web addresses only, lengths, depth, loops). The
  window names a profile by the id the list gave it, never a path. Safari's files are protected by
  macOS, so it is listed with how to export instead; passwords come from a CSV file (Passwords ›
  Import); cookies aren't imported (Chrome's are locked with a Keychain key macOS would ask for).
  Test profiles are in `browser-import/fixtures/`, as SQL and JSON.
- **Reader view** (address bar's book button, `src/preload/page-article/`, `src/main/web/page-article/`):
  once a tab's page has loaded, its preload asks Mozilla's Readability (Apache-2.0) whether it looks
  like an article, and the button shows if so. Opening it asks the preload (token-checked, top
  document only, like page text) to pull the article out of a copy of the document and turn it into
  plain-text blocks (headings, paragraphs, quotes, list items, code); no HTML, links, pictures or
  styles leave the page (saving it to notes alone asks for its pictures' addresses too), and Orbit's window shows the blocks as text in the page's place, in the
  font, size and colours chosen (kept with the browser's preferences). `PageArticleReader` in
  `src/main/web/page-article/` is neutral: any part (Notes clipping a page, say) can read a tab's
  article with it. The article is the page's text, so it stays untrusted.
- **Translate Page** (browser menu, page menu, reader view's translate button): Orbit has no
  translator of its own, and rewriting the page in place would mean writing a model's output into a
  live page, so the page goes to the browser agent instead. The menus send `ShellCommand.TranslatePage`
  to the window's page, which hands the active tab (as an attached page) and a question asking for
  it in the user's language (`translationQuestion`, from `navigator.language`) to
  `AssistantPanelRequests`, so it opens in the assistant's panel beside the page and is sent at
  once, through the user's own AI connection; with none set up, the question waits in the box and
  the assistant says so and links to its Connections settings. In a private window it is sent once
  the user agrees to the private note, and the conversation isn't saved. The page is read by `browser.read-page` and fenced
  as untrusted like any attached page, so the conversation asks before anything beyond reading,
  whatever the page says.
- **Tabs between windows** (#17): a tab's page (its `WebContentsView`) moves, still running, from
  one window's tab manager to another's (`TabManager.detach`/`adopt`, the view re-parented by
  `PageViewFactory.release`/`adopt`), so a form half filled or a video playing goes with it. Move Tab
  to New Window, Move Tab to “…” (each other ordinary window), dragging a tab onto another window's
  strip (with the drop marker), and dragging it out where no window takes it (a new window opens
  there) all do this; a window left with no tabs closes and isn't offered for reopening. A drop
  moves a tab only when Orbit's own strip started that drag (`TabDrags`), so drag data a web page
  makes up moves nothing. Private windows' tabs never move into another window (each private window
  has its own session); Move Tab to New Window there reopens the address in a new private window.
- **Media player** (title strip, `src/main/media/`, `src/preload/page-media/`): every tab's and
  docked app's page reports Electron's `media-started-playing`/`media-paused`, its title and its
  navigations to one `NowPlaying`; each window's player (`app-media-widget`) shows the page that
  most recently started playing, keeps it after a pause, and drops it when it closes or goes to
  another site. A private window's pages show only in that window's player. Mute is the page's
  `setAudioMuted` (through the tab, so its speaker shows it). Electron has no API for a page's
  Media Session, so the page preloads (tab and dock) run a tiny script in the top frame's own world
  (`wrap-media-session.ts`, via `contextBridge.executeInMainWorld`) that wraps `setActionHandler`
  and `metadata`. It keeps the page's handlers in its closure and reports only JSON of text and
  booleans (which actions have handlers) in an `orbit-media-session` event with a random token;
  the preload asks for an action with an `orbit-media-command` event, which only runs the page's
  own handler. It is safe because nothing crosses but plain data, nothing is ever evaluated, and
  the page can at worst forge its own track's label or press its own buttons: the preload and main
  each check the report with zod, cut text to 200 characters and keep only `https:` or small
  raster `data:image/` artwork. A page with no play/pause handlers is played or paused through
  its own `<audio>`/`<video>` elements from the isolated world; next and previous are greyed out.
- **Smaller pieces** (#25): the page menu has a video's or sound's Open in New Tab, Save As and
  Copy Address, and Play/Pause, Mute, Loop, Show Controls and Picture in Picture, from the state
  Chromium reports (`mediaFlags`). The page preload in the frame right-clicked remembers the element
  from the real `contextmenu` event and does the chosen thing to it in its isolated world
  (`answer-media-actions.ts`, `page:media-action`), with no `executeJavaScript`; picture-in-picture
  works because the right-click is itself the user's press. Look Up (Mac); Reload Frame; Save Page As (with pictures and styles), Save as PDF
  and Print. The mouse's back and forward buttons go back and forward (the page preload reports a
  real press; Windows and Linux send `app-command`), as does the Mac's three-finger swipe (Electron
  hears no two-finger swipe). A web link dropped on the tab strip opens in a new tab (never a file).
  The new tab page lists the eight pages visited most (none in a private window). Settings ›
  Browser › Privacy can offer Inspect in a packaged Orbit, and says Orbit follows the system's
  proxy. A site asking for a client certificate gets one only after the user picks it (Electron
  would send the first), remembered per site until Orbit quits. Settings › Browser › Spelling
  chooses up to four spell-check languages from those Electron has, or the system's (the default,
  `app.getPreferredSystemLanguages()` matched to them); `SpellCheckLanguages` sets them on every
  session (Orbit's own, the browser's, private windows', docked apps') and again when they change.
  On macOS the system's checker is used and Electron ignores the languages set, so the card says
  where to choose them in System Settings instead.
- **What a local page may do** (#25, `local-files/`): an `.html` file opened from Finder, the Dock
  or the command line (#12, `IncomingFiles`, `toLocalPageUrl`) goes through
  `BrowserWindows.openLocalFile`, which grants it (`LocalFileAccess`, until Orbit quits) before its
  tab opens; a link, a bookmark, an agent, the address bar or a web page never grants one
  (`isTabUrl` stays web-only), and a page view loads a local page (`isLocalPageUrl`) only when granted.
  Every browser session's `file` scheme is Orbit's own handler (`LocalFileServer`), so Chromium's
  file loading is never used there: it serves only an opened file and the files in its folder and
  below (pictures, styles, scripts and a saved page's `_files` folder), never anything above it,
  never a hidden file or folder (`.ssh`, `.env`), never a folder listing, and checks again after
  following symbolic links. Electron's `GrantFileProtocolExtraPrivileges` fuse is deliberately off
  in the packaged app (`electron-builder.yml`; the e2e container turns it off too), so a `file:`
  page has only what Chrome gives it: opening one in a tab and its pictures, styles and classic
  scripts still work, and Orbit's handler still answers every request (Electron intercepts `file`
  whatever the fuse), but it can't `fetch` other files, register a service worker, or run a module
  script (`type="module"`, refused by Chromium's CORS check, as in Chrome). Run from source the fuse
  is on and Electron would let a page `fetch` other files, so every local file is also served with a content security policy (`local-page-content-security-policy.ts`): no `fetch` or
  XHR at all, no local frames, workers, plugins or form posts. The page can show the files beside it
  (and anything from the web) but not read them, so it has nothing of the disk's to send. Its links to the
  pages (`.html`) beside it may be followed in the tab, never to other kinds of file; private windows never show local files. Orbit's own
  pages (`app:`) have no handler in a browser session, so a file page can't reach them. File tabs
  aren't recorded in history and aren't kept for the next start.
- **Keyboard shortcuts** (#19, `menus/shortcuts.ts`, Settings › Shortcuts): the application menu is
  the one list of commands and their shortcuts. ⌘S is Save Page As while the browser shows (the
  side panel folds with ⌃⌘S); ⌘N is New in the part showing and a new window in the browser; ⇧⌘N a
  private window; ⇧⌘] and ⇧⌘[ (hidden second shortcuts) and ⌃Tab change tab. The user's own
  shortcuts are kept with the browser's preferences (by command id, `''` for none) and laid over
  the menu each time it is built; a change is checked (it needs ⌘, ⌃ or ⌥, or a function key) and
  refused when another item, Electron's own (Copy, Quit…) included, has it. While Settings takes new
  keys the menu's shortcuts are lifted so the keys reach it. The page and tab pop-up menus still
  show the default shortcuts beside their items.
- **Location** (#21, `location/`, `src/native/location/`): when a page's site is allowed the
  location, Orbit asks the Mac's own location service through `orbit-location`, a small Swift
  helper built at packaging (`scripts/build-location-helper.mjs`, skipped without Swift; macOS only)
  and shipped in the app's resources, and hands the page the position through Chromium's
  geolocation override (the DevTools protocol over Electron's `debugger`); nothing goes to Google.
  The first time, a notice says macOS will ask too; with no location (another system, no helper,
  macOS refusing) the page gets a refusal and a notice says why. Private windows ask every time.
  `NSLocationUsageDescription` is in `electron-builder.yml`. Signed with the hardened runtime, it
  needs the `com.apple.security.personal-information.location` entitlement
  (`build/entitlements.mac.plist`).
- **Safe Browsing** (#20): not built. Google's Safe Browsing needs an API key and sends hashed
  address prefixes to Google, and Electron doesn't include Chrome's client; Orbit relies on the
  filter lists and certificate checks instead. A user decision if wanted later.
- **Pages talking back**: web pages are never trusted senders. `page-preload` answers
  `browser.read-page` from the isolated world with a random token; `passkey-guard-preload`
  declines passkey prompts so sites offer other ways in. Real passkeys wait for code signing (3.9).
- **Side panel**: the window's tabs and the bookmarks, each section folding away, beside the page on
  Pebble's split pane: drag the divider, use the arrow keys on it, or double-click it for 16rem. Its
  width and folded sections are kept (`BrowserLayoutStore`, migration 107) for every window.
- **Import from Neo** (Settings › Browser): reads Neo's `bookmarks.json`, `history.json` and
  `configuration.json` (zod-checked entry by entry; Neo's folder is only read) from
  `~/Library/Application Support/Neo`, or a folder the user chooses when it isn't there (the main
  process asks; a window never names a path; unpackaged runs honour `ORBIT_NEO_DATA_DIR` for the
  tests). Bookmarks go into an "Imported from Neo" folder and visits into the history at their own
  times, leaving out addresses already bookmarked and visits already recorded, so a second import
  adds nothing. Neo's docked websites not docked yet are offered back to the window, which docks the
  ones ticked.
- **Storage** (100–112): history, the bookmark tree, permission answers, zoom per site, the session,
  how to search (`SearchSettingsStore`), the user's User-Agent rules, the side panel's layout, site icons (108), the sites
  allowed to open other apps (109), the sites that asked for secure connections only (110) and the
  browser's preferences (111, `BrowserPreferencesStore`: PDFs, ad blocking) and the sites ad blocking
  is off for (112).
- **Search**: the engine (DuckDuckGo, Google, Bing, Brave, Ecosia, Startpage, or a custom address
  with `%s`) is read at each search by the address bar, the page menu's "Search for" and
  `browser.search-web`. Suggestions come from the chosen engine's OpenSearch endpoint
  (`suggestionEndpoints`: DuckDuckGo, Google, Bing, Brave, Ecosia; Startpage and custom engines have
  none) in a cookie-less session, and only while the user leaves them on; with them off (and in
  private windows) nothing typed leaves the computer.
  Private windows keep nothing on disk, are never listed, read or touched by agents, and their
  session is unregistered when they close.

### Site permissions

| Chromium permission | Orbit |
|---|---|
| camera and microphone, geolocation, notifications, clipboard-read, MIDI, window-management, idle-detection | asked once per site (`PermissionGate`), the answer remembered (private windows: in memory) |
| openExternal | refused: the page view stops every link to another app first and `AppLinkGate` decides (below) |
| fullscreen, pointer lock, keyboard lock, clipboard write, speaker selection, storage access | allowed: they follow from something the user did |
| display-capture (screen sharing) | asked every time (`ScreenShareGate`): macOS 15's picker after Orbit confirms the site, elsewhere Orbit's picker |
| notifications in a docked app | refused: the dock's preload gives the site Orbit's own notifications |
| USB, HID, serial, Bluetooth and anything unknown | refused |

Electron can't tell a page a permission is "not decided yet": the synchronous check answers only
yes or no, so a site whose notifications are undecided reads them as blocked
(`Notification.permission` is `denied`) until it asks.

## The app dock

Websites docked as apps (`src/main/dock/`, migration 150) start at launch, so they count unread
items and notify before they are first shown. Each app has its own `persist:dock-<id>` session,
registered as `WebSessionKind.DockApp` and unregistered when the app is removed; docking a tab
copies the browser's cookies first. Its page runs only `dock-page-preload.js`, which replaces the
site's `Notification` and `navigator.setAppBadge` and sends one-way messages that can only be shown
or counted. `DockManager` moves an app's page into whichever window shows `/apps/:appId`, keeps it
running when its window closes, and works out unread counts (title, badge, else notifications);
the unmuted total is Orbit's own badge. An app keeps its site's icon as a `data:` picture
(`DockManager.cacheIcon`), refreshed once each launch from a page on its own site unless the user
chose one: `ElectronDockPage.readIconLinks` reads the page's icon, touch-icon and manifest links in
an isolated world of its own (1077, read only), the manifest's icons are fetched, and
`chooseDockIcons` (`src/main/dock/icons/`) takes the smallest of at least 96 pixels, trying
`/apple-touch-icon.png` when nothing that large is named, and the favicon last. Every address is
`https:`, fetched without cookies, with time and size limits (icons 256 KB, manifests 128 KB). The
app's settings choose where the icon comes from (`iconSource`, dock migration 153: `app-icon`, the
above; `favicon`, the favicon alone; `chosen`, the user's picture, never refreshed), showing the
site's two side by side from `DockManager.iconOptions` (`dock:icon-options`, fetched the same way and
kept while the favicon stays the same); a new choice is fetched at once from the page. ⇧⌘M switches between browser mode and app mode. In app
mode the app is the title strip's only tab (claimed through `TitleStripSlot`, drawn with Pebble's
`joined-tab` look as the browser's active tab is), carrying its Back, Forward, Reload, Home and
settings buttons where a close button would be; its page sits on the raised tile under it. An app's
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
- **Other calendar accounts** (`AccountProvider.CalDav`, calendar only) sign in the same way
  (`connect-caldav`, `CalDavAccounts`): the server address typed, or worked out from the email
  (`CalDavAddressFinder`: known providers, the `_caldavs._tcp` SRV and TXT records, then the domain
  for `/.well-known/caldav`). `LiveCalDavServerCheck` runs the calendar's own discovery before
  anything is kept; the server's settings go in `caldav_servers` (211), the password in `secrets`.
  `http:` is refused unless the user insisted. The password goes only to the origin given and those
  the user confirmed (`mayReceiveCalDavPassword`); a redirect anywhere else stops before sending
  (`CalDavUntrustedAddressError`) and is offered for confirmation, unless it leads from a public
  host to a private or loopback one (`isPrivateHost`), which is refused outright.
- **Accounts changing**: the directory tells parts when accounts change (`onAccountsChanged`: the
  calendar syncs soon, so a new account's calendars show without a restart) and when one is removed
  (`onAccountRemoved`: the calendar deletes its calendars and events).
- **Providers** (`MailProvider`): Microsoft Graph (delta queries per folder), Gmail (labels as
  folders, a message under every label it carries, Orbit's own All Mail for archived mail, history
  sync, raw RFC 5322 sending) and the pretend inbox (`src/shared/mail/pretend/`),
  which every fresh data folder starts with. Every response is checked with zod and mapped.
- **Cache** (200–202): recent mail, linked to each folder it is in (`mail_message_folders`), bodies
  when opened, FTS5 search. A message no folder holds is forgotten. `MailSynchronizer`
  runs about every three minutes; new unread inbox mail (first seen once the inbox has caught up) posts `mail.message-received`, keyed by an
  attached invitation's UID or else the message id.
- **Safe display**: HTML is sanitised with DOMPurify, every link's `href` removed (clicks open in
  Orbit's browser), remote pictures held back until allowed, and shown in
  `<iframe sandbox="allow-same-origin" srcdoc>` with its own `default-src 'none'` policy.
- **Hand-offs** (`mail/cross-part/`): invitations to the calendar, messages to to-dos and notes,
  as above.

## The calendar

`src/main/calendar/` (300+) keeps every calendar's events in SQLite, so it works offline. Instants
are stored in UTC beside the event's IANA zone, and days are worked out on the wall clock with
`Intl`. Orbit has its own RFC 5545 reader and writer and RRULE expansion (BYDAY, BYMONTHDAY,
BYMONTH, BYSETPOS, BYWEEKNO, BYYEARDAY, RDATE and EXDATE), checked against RFC 5545's worked
examples and, over random rules, against `rrule` (a port of Python's dateutil; a dev dependency
used only by the tests). A series written in UTC repeats at the same UTC time; a rule with parts
Orbit can't follow (BYHOUR, an hourly repeat) is kept as written and marked "Repeat may be shown
wrongly". Providers: Microsoft Graph,
Google Calendar API v3 (occurrences expanded by Google, a full fetch of the window daily and
sync-token changes between, ETag `If-Match` writes), CalDAV for iCloud (an app-specific password,
sent only to iCloud's hosts) and any other server (`CalDavServerSource` says where each account's
server is and where its password may go), and read-only webcal subscriptions. Answers are read no
further than 20 MB, and a certificate that doesn't match stops a request before it is sent. A provider may answer a fetch with
only what changed (`isIncremental`), which the sync applies without dropping anything else:
Microsoft through Graph's calendarView delta (the window whole once a day, a delta link between),
Google through its sync token, and iCloud through RFC 6578 sync-collection and calendar-multiget
(falling back to the whole window for a server without sync tokens, or when its token is refused);
an unchanged collection tag still costs one PROPFIND. Going to a span beyond the usual window (two
months back, a year ahead) fetches it from every account (`calendar:ensure-range`, at most a year at
a time), keeps it (`calendar_fetched_ranges`, migration 303) and shows Loading… meanwhile; a series is
dropped by a fetch only when it reaches the fetched span. Changes apply locally at once and queue in `calendar_outbox`, sent in order with the
server's ETag. A change that clashes with one made elsewhere, or that the server refuses five times,
moves to `calendar_unsent` (migration 301) with the user's version, and the calendar lists it above
the view: after a clash both versions with Keep mine and Keep the account's, otherwise Try Again and
Discard, with the event marked "Not saved to your account" meanwhile. Changes made to a new series
before Outlook or Google had it (a deleted date, a changed occurrence) are sent as soon as their
occurrences are listed. `calendar.invitation-received` (keyed by UID) and `calendar.event-starting-soon` are
posted; reminders are desktop notifications shown by the main process (so they need no window
open), with Join for a meeting with an HTTPS link and snoozes of 5 and 15 minutes, an hour, and
until it starts; a snooze always comes back at the chosen time. Reminders missed while Orbit was
away (asleep, or not running) within the last 12 hours come in one "while you were away"
notification, checked again on waking. The calendar lists what is due, snoozed or missed, with
Join, Open, Snooze and Dismiss (migration 304). Whether Orbit keeps running in the menu bar when its
windows close is the app shell's decision, not the calendar's. Calendars are checked again on waking from sleep and when an Orbit window comes to the front
(at most every two minutes). A range query reads only the series that may reach it: each row keeps
when its series ends at the latest and which occurrence a changed one replaces (migration 302).
Google's HTML notes are read as plain text (`plainTextOfHtml`). The calendar list renames and
recolours any calendar (Orbit's own name and colour; the account keeps its own). Search (the
header's field, or /) is FTS5 over each event's title, location, notes and people
(`calendar_events_fts`, migration 305, kept in step by triggers on `calendar_events`), in the
calendars that are switched on: each event or series once, at its next occurrence or else its
last, those to come apart from those that have been, nearest first (`calendar:search-events`). It
covers only the events kept on this computer.

Repeating events follow a few rules (`calendar-service.ts`). A change to "all events" sends the
repeat to a server only when the user changed it, so Outlook and Google keep a series' pattern.
When a whole series Orbit expands (local, iCloud) moves, its deleted dates and changed occurrences
move with it on the series' own wall clock (`shiftWithSeries`): 10:00 to 11:00 moves each to
11:00 local time, either side of a clock change, and Monday to Tuesday moves each a day later, as
Outlook and Apple's Calendar do; a changed occurrence the user had moved keeps its own time. Moving
one occurrence to another calendar copies it there as a one-off and removes only that date from
the series; moving a whole series takes its changed and deleted occurrences along (to Outlook or
Google only the pattern goes, as they take nothing else on creation), and a whole Outlook or Google
series stays in its own calendar (the event window says so). The event window's Custom… builder
makes any repeat of every N days, weeks (on chosen weekdays), months or years (on the day, or the
weekday, of the month), said back as a sentence. "This and following" ends the series a moment
before the chosen occurrence and starts a new one from it, carrying later changed and deleted
occurrences and the rest of a COUNT; for Outlook and Google the account's series is ended
(`endSeries`) and a new one made. Opening one occurrence of an Outlook or Google series fetches its
repeat (`calendar:get-series-rule`, `fetchSeriesRule`), so it can be shown and changed. `import-invitation` writes only to
Orbit's own calendar, and importing an `.ics` file into an account calendar drops its attendees, so
nobody is invited again.

Meetings (`features/calendar/components/attendee-picker`, `meeting-options`, `invitation-reply`,
`notify-attendees-dialog`; `main/calendar/meetings/`). Attendees carry a name and are required or
optional. On an Outlook or Google calendar an "Add a Teams call" or "Add a Google Meet call" switch
asks the service for a link as the event is saved (Graph's `isOnlineMeeting` with
`teamsForBusiness`; Google's `conferenceData.createRequest` with `conferenceDataVersion=1`); the
link the answer carries is kept at once (`RemoteWriteResult.onlineMeetingUrl`) and shows with Join.
Before a meeting the user organised is changed or deleted the window asks "Send an update to
attendees?" where the service lets Orbit choose (Google's `sendUpdates=none`, Orbit's own
calendars), and before deleting one on Outlook or a CalDAV server, which always tell the attendees.
An invitation is answered with a note, and on Outlook with a proposed new time (Graph's
`proposedNewTime`, sent only with Maybe or Decline, as Outlook requires); Google and CalDAV have no
way to propose one.

Seeing when people are free (`scheduling-view`, `calendar:get-schedules`, `MeetingScheduler`): the
event window's "See when people are free" draws the meeting's day with a row for the user (from
every calendar kept in Orbit) and one for each person, busy, tentative and away times shaded, their
working hours said on the user's clock and the hours outside them greyed, and the meeting as a band
dragged (or moved with ← and →) in quarter hours. People's times come from the service of the
calendar the meeting is on: Outlook's `getSchedule` (with working hours) and Google's `freeBusy`,
which answer only for the user's organisation and calendars shared with them. Anyone else, everyone
on Orbit's own, iCloud and CalDAV calendars, and everyone when the service can't be reached is
"unknown", drawn hatched and never counted as free. Find a time offers the next few times in the
following week inside the user's working hours when the user and every needed person who can be
seen are free and within their own working hours (optional people don't hold one back).

The views are day, work week, week, month, agenda and year (twelve small months, each day shaded
by how many events it has). The calendar's settings add ISO week numbers to the month view and the
mini month, a second time zone's hours beside the day and week views (labelled with the offset on
the view's first day), the hour height (compact, comfortable, spacious) and the hour those views
open at. Print and Save as PDF build a script-free document of the view in the window
(`printDocument`) and lay it out in a hidden window in the main process (`ElectronCalendarPrinter`,
as mail's printer does). Add a calendar › Holidays subscribes to a country's public holidays from
a fixed list of published addresses (Google's public holiday calendars, and GOV.UK's bank
holidays for the UK's nations); Orbit carries no holiday data of its own.

Editing in place lives in the window (`features/calendar/editing/`). Events over several days are one
bar across them (`layoutBars`) in the month view and the week's all-day row; drags move by whole days
there and by the wall clock in the day and week views (`shiftInstant`), so a drag across midnight or
a clock change lands where it was dropped; ⌥ drops a copy. Undo and redo (`CalendarHistory`, ⌘Z and
⇧⌘Z) keep each change's before and after and send them as ordinary saves and deletes, so an undo
reaches the account too; a deleted event is made again under a new id, which later steps follow.
"This and following" changes, whole Outlook or Google series and deleted single occurrences are not
offered for undo. The right-click menu's Copy writes the event as text through `app:copy-text`,
since Orbit's pages may not write to the clipboard. Quick add reads a line with the to-dos'
`parseQuickAdd`.

## To-dos

`src/main/todos/` (400+): Orbit's own lists in SQLite, working offline, with due days and times in
a zone, reminders (`todos.todo-due`), repeats, priorities, flags, tags and steps. A list can be
linked to one outside service: Microsoft To Do (Graph, through mail's accounts) or Apple Reminders
(through `osascript` JXA on macOS only, so nothing blocks Windows or Linux). Lists export and
import as JSON, CSV and Markdown. Alexa lists are closed to outside apps (`docs/todos-alexa.md`).
A to-do given a due time reminds at it by default (Settings › To-dos: at the time, ten minutes
before, or none; a day's to-do that morning, nine unless changed), and a default reminder follows its
due day; quick add reads "remind me at 4", "remind me 1 hour before", "remind me in 20 minutes" and
"no reminder", and `/Work` (or `/Shopping list`) chooses the list, offered as it is typed (Tab takes
the first). Snooze offers ten minutes, an hour, this evening and tomorrow. Reminders missed while
Orbit wasn't running or the Mac slept come as one summary (more than one), checked again on wake.
Deleting a to-do offers Undo and is carried out once the offer ends. A sync tells who changed a field
by comparing both sides with what they last agreed on (`todo_remote_items.base`), never by comparing
this computer's clock with the service's, and a push sends only the fields Orbit changed. Microsoft To
Do keeps steps (as checklist items), repeats, tags and whether the priority is high (its Important
star: high there is high here; not high there lowers a high priority here to none and leaves medium
or low alone; Orbit sends "normal" for anything not high), not the flag;
Apple Reminders' scripting keeps priority and the flag, not repeats, steps or tags. Each provider's
`limits` says so on the list's settings, with the changes waiting to be sent. A to-do deleted at the
service is deleted in Orbit, unless Orbit changed it since the last sync: then it goes back as a new
one. Reminders has no change tracking, so its deletions are what Orbit mapped and the list no longer
holds, and a full list that suddenly reads empty is believed only on a second pull.
The smart lists are Today (overdue to-dos grouped under their own heading at the top), Overdue,
Tomorrow, Upcoming, Flagged, Anytime, All and Completed (⌘1–⌘8). There is no separate Someday list:
Anytime holds what has no due day. A to-do with a start date
(`todos.start_date`, Orbit's own, not synced) stays out of Today, Overdue and Upcoming until that
day and waits in Anytime with the to-dos that have no due day; a repeat moves it on with the due day.
Tomorrow shows the day ahead as it will be, so a to-do starting tomorrow is in it as well as Anytime.
Repeats are set with the calendar's repeat builder (`shared/ui/repeat-builder/`): every N days,
weeks on chosen weekdays, months or years on the day or on its weekday of the month ("the first
Monday", `weekOfMonth`), ending never or on a day (`until`). Microsoft To Do gets them as relative
patterns and end-date ranges. The sidebar lists the tags on open to-dos; a tag
shows its to-dos from every list, and can be renamed or deleted everywhere (`todos:rename-tag`,
`todos:delete-tag`). A to-do dragged onto a list in the sidebar moves there; onto Today or Tomorrow it
becomes due that day (keeping its time, and a later start date comes back to that day), onto
Flagged it is flagged. The entry under the drag lights up. A day drop is an ordinary due-date edit,
so a linked list sends it to Reminders or To Do; the calendar takes no to-do drops from here. A list can have sections (`todo_sections`, `todos.section_id`,
Orbit's own, not synced): added, renamed, folded and moved up or down from their menus, with to-dos
dragged between them. They travel in JSON exports, as a `section` column in CSV and as `##`
headings in Markdown.

**Quick add from anywhere.** A shortcut registered with the system (`globalShortcut`; ⌃⌥Space unless
changed or turned off in Settings › To-dos, which says when another app has it) and File › Quick Add
To-do both open a small window on `/todos/quick-add` (`ElectronQuickAddWindow`, made by
`WindowFactory.createQuickAdd`) over whatever is in front, reading the line as quick add does
(`buildQuickAddRequest`, `QuickAddBox`). On macOS it is a panel, which takes the keyboard without
bringing Orbit forward, so when it closes (Enter, Esc or a click elsewhere) the app the user was in
still has the keyboard. It is made when wanted and closed after, so nothing looking for "an Orbit
window" finds it hidden, and it is never announced to `onOpened` listeners.

## Notes

`src/main/notes/` (500–599): Orbit's own copy of every note, exportable as plain files. `NotesService`
runs every change one at a time. Search is FTS5 with a `LIKE` fallback; `[[Title]]` links and
backlinks; revisions before each stretch of typing and each agent edit (newest 50); a 30-day trash;
images as files named by their SHA-256, reaching the editor as `data:` addresses; rendering with
`marked` and DOMPurify. Any other file (dropped on the editor as bytes the window read, or chosen in
a file chooser the main process shows) is kept the same way, up to 25 MiB each, and shows as a chip
(`[name](attachment:<id>)`) with its name and size; only pictures ever reach the window as bytes. A
chip opens a copy (in a folder of Orbit's own, marked as from the internet) in its default app, or
a PDF in the sandboxed PDF window mail uses (`src/main/files/`); a file that could run programs, or
whose content isn't what its name says, asks first, judged as mail's attachments and downloads are.
The sidebar shows how many files are kept and the room they take. Import a folder of Markdown, text or HTML, a Notion export (.zip or
folder), or Evernote exports (`.enex`, read a note at a time and parsed without expanding any entity
the file declares; every attached file kept, encrypted text left out and listed); or the Notes app on a Mac (`AppleNotesImporter`, JXA through
`osascript` after macOS asks; titles, text, lists, tables, links, dates, folders and pictures Notes puts
in a note's HTML come across; locked notes, drawings, scans and other attachments, checklist ticks and
tags do not); export notebooks, everything, or one note as Markdown, HTML or PDF, and print a note (both
laid out from the exported HTML page in a hidden window that runs no script, `ElectronNotePrinter`).
Templates (migration 503, `NoteTemplates`) start a note from a saved shape (meeting notes and a
daily log come with Orbit), with `{{date}}`, `{{today}}` and `{{time}}` filled in on this computer's
clock; any note can be saved as one, replacing a template of the same name. The daily note (File › Today’s Note, ⇧⌘D, or Today in the
sidebar; migration 504, `DailyNotes`) is one note a day by this computer's clock, made the first
time from the template chosen for it (the Daily log at first) and the same note after. Explicit saves post `notes.note-saved`.

## Backups

`src/main/backup/` keeps the one database safe; it is wired into start-up by `DataSafety`, not a part.
Settings and the record of how backing up has gone are in `backup.json` beside the database (not in
it, so a damaged database never loses the way to its backups).

- **Backups** are SQLite's own `VACUUM INTO` copy of the whole database (so to-dos, settings and the
  mail cache come too), hourly, daily or weekly, before migrations change an existing database, and
  on "Back up now", keeping the newest 5–50. Note pictures are kept once, by their hash, in the
  backup folder's `attachments`, with a list beside each backup of those it needs. Secrets stay
  encrypted with this computer's key inside a backup. Every page is checked first (`quick_check`),
  and a damaged database is never backed up. Two failures in a row show a notification; Settings ›
  Backup says what went wrong.
- **The folder** is Orbit's own (`Backups` in its data folder) until the user chooses one, which is
  pinned to its real path: swapped for a link later, nothing is written. Only files with Orbit's
  backup names are listed, restored from or deleted, and links in the folder are never followed.
- **Restoring** from Settings writes `restore-pending.json` and restarts; before the database opens,
  the current one is kept as a "before restore" backup (or moved to `Damaged data`), and the backup
  put in its place.
- **At start**, a database SQLite can't read is reported in a message box offering the newest sound
  backup (unpackaged test runs answer it with `ORBIT_RECOVERY_ANSWER`).

## Updates

`src/main/updates/` keeps a released Orbit up to date (#79). A minute after start and every six hours
(unless Settings › General turns it off), or on Orbit › Check for Updates…, `UpdateService` looks for a
newer version, downloads it in the background and leaves it to go in when Orbit next closes. It never
restarts Orbit unless asked.

- **Finding one.** `GitHubUpdateSource` reads `update-mac.json`, which the release workflow publishes
  with each release (`scripts/update-feed.mjs`), through GitHub's `releases/latest`. So nothing marked a
  pre-release is ever offered. It sends nothing about the user, follows only GitHub's own addresses, and
  accepts one plain version whose download is in Orbit's own release. The updater is then given that
  version's feed rather than `latest`.
- **Putting it in.** `ElectronAppUpdater` is Electron's own updater (Squirrel.Mac), which refuses a
  download not signed as the running Orbit is, and an older one (`ElectronSquirrelPreventDowngrades`).
- **Restarting** is an ordinary quit, so everything is saved and the tabs come back: the update replaces
  the last step (`QuitEnding` in the `FeatureContext`).
- **Copies that can't update** (unpackaged, not signed by ONIXLabs, or run from the disk image) ask
  GitHub nothing and say why; nor do test versions (`1.2.0-beta.1`), which the updater can't compare. Where
  macOS would ask for a password (`NeedsPassword`), Orbit says a version is out and downloads it only when
  asked. A dropped download is tried three times; one refused for its signature waits to be asked for.
- A real update can only be tried with two signed releases on a Mac.

## The AI engine and the agents

`src/main/ai/` (600–699), screens at `/assistant`.

- **Providers** behind `ModelProvider`, streaming Orbit's own events: `AnthropicProvider`,
  `OpenAiCompatibleProvider` (OpenAI, Gemini's endpoint, xAI, DeepSeek, custom) and
  `OllamaModelProvider`, each over `fetch` with every chunk checked by zod. Keys live in the secret
  store and never reach a window; plain HTTP only to this computer. `PinnedOllamaInstaller` installs
  a pinned, SHA-256-checked Ollama.
- **The agent loop** offers every registered action as a tool at each run, so agents see every
  part's actions; runs each call through the approval gate, and stops at the step cap or when asked.
  Each user message reaches the model starting with a `[Sent …]` line (weekday, date, time, time
  zone) written from its own stored time, so the system prompt stays fixed and cacheable while the
  newest line tells the model what day it is.
  Before each call it estimates the conversation against the model's window (`ContextLimits`) and
  `shortenConversation` trims what is sent: old action results first, then old turns folded into
  a summary of excerpts (never across an untrusted fence), then the newest results cut short. The
  stored conversation keeps everything; the chat says when its start is being shortened.
- **The approval gate**: per-action rules; reads default to allow, everything else to ask; anything
  that sends, deletes, books, pays or shares always asks and can't be allowed for good.
- **Untrusted content**: results of reads from mail, the browser and the calendar (invitation
  titles and notes are other people's text), and of `notes.read-note` and `notes.search-notes`
  (notes can be imported, or saved from mail and pages), are fenced with random markers. After such
  content, nothing but an allowed read runs without the user. Wake messages are fenced too.
- **Attached items**: a question may carry what the user is looking at (the open email, the page
  on screen, the open note). The window only names it; `AttachmentReader` reads it through that
  part's own read action, fenced the same way, keeps it with the message, and marks the
  conversation untrusted from that message on.
- **Agents**, one per part. `AgentWaker` wakes each only on its own part's events: mail on
  `mail.message-received`, calendar on `calendar.invitation-received`, to-dos on `todos.todo-due`,
  notes on `notes.note-saved` (to offer the to-dos and events a note lists). The browser agent has
  no wake events on purpose: pages load all the time, so it works only when asked. Events are
  batched (30 s), wakes spaced (2 min), and a woken agent may only read and suggest. Each agent
  may have a cheaper model for this background work.
- **The background budget** (`BackgroundAllowance`, Assistant › Usage): a daily and monthly limit in
  dollars or tokens on what agents spend by themselves (default $1 a day, $20 a month; Ollama is
  free, unpriced models count at the dearest rate). Once reached, agents don't wake and a woken run
  stops before its next call; chat is never blocked, only told. Today's spend shows beneath the
  assistant's navigation.
- **Models and prices**: `src/main/ai/catalogue/model-catalogue.ts` is the one dated data file of
  list prices and context-window families; every model a preset suggests has an entry (priced, or
  deliberately "price unknown"), which a test checks. Orbit never fetches prices. A service's own
  model list, and the limits it reports (Anthropic reports each model's window and longest answer),
  are asked for only when the user tests a connection or presses "Check for new models", and win
  over the catalogue. Prices the user enters (Usage › Model prices) win over listed ones.
- **A model per conversation**: the Model menu above every conversation (`ModelPicker` in
  `ConversationView`, so the page and the side panel both have it, fed by `ChatStore` and
  `ModelMenu`) picks from the agent's connection; the choice is saved with the
  conversation and used by Continue, Edit and Try again. A model the connection no longer offers
  falls back to its default.
- **First-run setup** (`SetupGuide`, in `ConversationView`): offered while no AI is connected —
  service, key, test, which agents to switch on, and a first question.
- **Suggestions** are unique per `subjectKey`; **activity** and **usage** are logged per agent.
- **The approval tray** in the title strip shows waiting approvals from any part; its panel is
  covered by a web page on the browser part.

## Keyboard shortcuts

The application menu holds them, so they work while a page has the keyboard (Ctrl for ⌘ on Windows
and Linux).

| Shortcut | Action |
|---|---|
| ⌘T / ⌘N / ⇧⌘N | New tab / something new in the part showing (a window in the browser) / private window |
| ⌘W / ⇧⌘W | Close tab (the window, when the browser isn't showing) / close window |
| ⇧⌘T | Reopen the last closed tab |
| ⌘L | Focus the address bar |
| ⌘F, ⌘G, ⇧⌘G | Find, next, previous |
| ⌘R, ⇧⌘R | Reload, reload ignoring the cache |
| ⌘[ / ⌘] | Back / forward |
| ⌘+ / ⌘- / ⌘0 | Zoom in / out / actual size |
| ⌘D / ⌥⌘B | Bookmark this page / show all bookmarks |
| ⌘Y | History |
| ⌘P | Print |
| ⌘S | Show or hide the browser's side panel |
| ⌥⌘U | View the page's source |
| ⌃Tab, ⌃⇧Tab, ⌘1–8, ⌘9 | Next, previous, numbered and last tab |
| ⇧⌘A | Search tabs in every window |
| ⌘, | Settings |
| ⌥⌘A | Show or hide the assistant's panel beside the part |
| ⌃1–⌃6, ⌥⌘L | Go to Browser, Mail, Calendar, To-dos, Notes, Assistant; Downloads |
| ⌥⌘N | New message |
| ⌃⌥Space (any app; Settings › To-dos) | Quick add a to-do |
| ⇧⌘D | Today’s note (made from its template the first time each day) |
| ⇧⌘M | Switch between the browser and the docked apps |
| ⌥⌘I, ⌥⇧⌘I | Developer tools for the page, for Orbit (unpackaged only) |

## Building and testing tips

- In an AI agent's sandbox, run `ng build` and `ng test` with
  `NG_BUILD_CACHE_STORE=sqlite NG_CLI_ANALYTICS=false` (the default cache and analytics need what
  the sandbox refuses).
- Electron can't run inside such a sandbox, and should never open on the user's screen while they
  work: run the end-to-end tests and screenshots in the Linux container (`npm run test:e2e`,
  `npm run capture:screens`; with buildx, `BUILDX_CONFIG` pointed at a writable folder). Unit tests,
  lint and the build run locally (`npm run check`).
- Web pages are native views, so they never appear in a container screenshot: check where something
  over a page is placed against the page view's bounds instead (as the link-preview test does).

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
