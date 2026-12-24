# ONIXLabs Orbit — Plan

_Draft for review, 20 November 2026. Nothing here goes onto GitHub until it has been reviewed._

This plan turns the handoff and the planning discussion into epics, features and tasks. It builds on
three existing projects: Neo (the pilot), Studio (structure and AI) and Pebble (the look). Technical
questions are left to the start of each epic, as agreed, but each epic lists the ones we already know.

---

## 1. What we're building

Orbit is a free desktop alternative to Shift Browser. It brings five parts together in one app:

1. a web browser with an app dock
2. an email client for several accounts
3. a calendar
4. a to-do list manager
5. notes

The parts are linked by AI that works with any provider. Email, calendar, to-dos and notes are built
into Orbit. Websites can still be docked, but they get little or no AI help.

It's built for the user first, then the public. It's built to a public standard from day one, and on
the Mac first, without choices that would block Windows or Linux.

## 2. Decisions

### From the handoff

- **Bring your own AI.** Online services and Ollama on the user's own computer.
- **No central agent.** One focused agent per part, each able to use any part's actions.
- **Agents wake only when something happens in their own area.**
- **Agents suggest; the user approves** anything that sends, deletes, books, pays or shares.
- **Email and calendars stay in the user's accounts.** To-dos and notes are always kept on the
  computer, and each list or notebook can be linked to one outside service.
- **No Orbit cloud sync service** for now.
- **A full download manager.** Torrents come later, as their own epic that users switch on.
- **Tor is left out**, and stays on the "maybe later" list.
- **Pebble** for the look.
- **First release:**
  - Done properly: the browser, the app dock and Outlook email.
  - Working but basic: the agents, calendar, to-dos and notes.

### Made in planning (20 November 2026)

- **Orbit stays on Electron.** Passkeys from iCloud Keychain and 1Password, and signing in with a
  phone, are must-haves. That work waits until the app can be signed with an Apple developer
  identity (see feature 3.9).
- **Pebble's sources:**
  - Colours, spacing and fonts come from onixplayer, whose colours already meet the WCAG AA
    contrast standard.
  - The building blocks are rebuilt in Angular, following Stride's versions.
  - Pebble lives in its own folder in Orbit, so it can become a shared package later.
- **The app shell uses Pebble's matte grey**, not Neo's glass background. All colours stay in one
  place, so the look can change later.
- **Built locally first.** There's no GitHub repo yet. Work is committed to the local repo, never
  pushed, and the plan goes onto GitHub after the user has checked it.

### Made on 22 November 2026

- **Orbit keeps running in the menu bar** once its windows close, so reminders and new mail still
  notify. Settings › General turns this off, and can also open Orbit at login.
- **⌘S and ⌘N match other browsers** while the browser shows: ⌘S saves the page, ⌘N opens a new
  window, ⇧⌘N a private one. Folding the side panel moves to ⌃⌘S. Elsewhere ⌘N still makes a new item.
- **Notes get a live-preview editor**, as Obsidian has: the Markdown stays exactly as typed, and its
  symbols hide once the cursor leaves a line.
- **"Share my location" uses the Mac's own location service**, not Google's.
- **Protected video and music is decided together with signing** (issue #15). Netflix, Prime
  Video, Disney+, Spotify's web player and Apple Music need Widevine, which standard Electron leaves
  out. The only practical route is castLabs' edition of Electron, with each release signed through
  their service:
  - For: those services play in the browser and as docked apps.
  - Against: Orbit then waits on castLabs to follow each Electron release, which can slow security
    updates and works against staying within one version of the latest. Releases gain a second
    signing step, on top of Apple's.
  - Until then, those sites can't play in Orbit.

### Technical choices (decided, reported here)

- **Base:**
  - Electron's current stable version when we start, kept within one version of the latest.
  - Angular 22 for the screens.
  - esbuild for the parts that aren't screens, electron-builder for packaging, Node 24.
- **Processes:** `main`, `preload`, `renderer` and `shared`, following the Electron house style.
  Nothing in `shared` imports Electron or Node.
- **A checked messaging bridge.** Every message between processes has a named contract, and its shape
  is checked automatically on both sides. The main process also confirms which window sent it.
  Studio and Neo only check by hand, and neither ties each channel's name to its message shape, so
  the two sides can drift apart; Studio doesn't check the sender at all. This replaces both.
- **Storage:**
  - SQLite (the version built into Node) holds history, downloads, the email cache, to-dos, notes
    and settings.
  - It runs on a separate thread, so the app never freezes while it reads or writes.
  - Secrets are locked with the computer's secure storage. Settings no longer live in the screen's
    local storage, as they do in Studio.
- **Web pages:**
  - Every page and docked app runs in its own isolated view, never in the app's own window code.
  - Menus and prompts that must appear over a page use small windows of their own, Neo's
    `PopupHost`, styled with Pebble.
- **Quality:**
  - Strict TypeScript and ESLint, following the house style.
  - Vitest for unit tests and Playwright driving the real app.
  - CI formats, lints, builds and runs both sets of tests.
  - The user checks each step in the running app before it's called done.
- **Git:** commit each finished piece, never push.

---

## 3. Epics

Each epic lists its features, the tasks inside each feature, what "done" means, and the questions to
settle when it starts. Effort is a rough size: S (a day or less), M (a few days), L (a week or more).

### Epic 1 — Foundations

The project itself, and the borrowed pieces every other epic stands on.

**1.1 Project set-up (M)**
- Create the Angular 22 project. Add the `main`, `preload` and `shared` folders, each with its own
  TypeScript settings.
- Use esbuild for the main process and preload, and the Angular CLI for the screens. Add one command
  that runs the app while developing.
- Turn on strict TypeScript, ESLint (`typescript-eslint` strict, plus `angular-eslint`) and
  Prettier, as set out in the house style.
- Add `README.md` and `docs/architecture.md`, starting from Neo's `context.md`.

**1.2 Secure window baseline (M)**
- Create one window factory with the hardened settings: sandbox on, page isolation on, no Node in
  pages, no `<webview>`.
- Set the content security policy, a permission handler that refuses by default, blocks on
  navigation and new windows, and a safe "open in your normal browser" check.
- Serve the app from its own `app://` address in production.

**1.3 Checked messaging bridge (M)**
- Keep one list of channel names, and give each channel a contract with its message shape and
  answer.
- Check every message as it arrives, on both sides, and confirm which window sent it.
- Expose one typed interface to the screens through the preload, and nothing else.
- Add a stand-in version for tests, borrowing the idea from Neo's `src/testing/`.

**1.4 Storage (M)**
- Run SQLite on its own thread, with numbered upgrades to its layout (migrations).
- Store settings properly, with defaults, upgrades and change notifications to the screens.
- Lock secrets with the Mac's secure storage, using Studio's `credential-store.ts` pattern.

**1.5 Logging (S)**
- Port Studio's `logger.ts` and `redaction.ts`.
- Hide secrets in every log line, not just in some places as Studio does today.
- Keep rotating log files once the app is packaged.

**1.6 Tests and CI (M)**
- Run unit tests with Vitest through the Angular CLI, with coverage limits.
- Run Playwright against the real app, using a throwaway data folder (from Studio's `e2e/`
  fixtures).
- GitHub Actions: format, lint, build, unit tests, end-to-end tests and a packaging check.

**1.7 Packaging, signing and updates (L, partly waits on the user)**
- Package with electron-builder (a `.dmg` for the Mac).
- Sign and notarise the app, with the ONIXLabs Apple developer identity.
- Update automatically from GitHub Releases. On the Mac this only works for signed apps, so it also
  waits on signing.
- Set up a release workflow.

**1.8 Shared app services (M)**
- Notifications.
- Keyboard shortcuts the user can change.
- Light, dark and "follow the system" themes.
- A first-run setup.

**Done means:** an empty but secure Orbit window opens, saves a setting, survives a restart, passes
CI, and packages into a `.dmg`.
**Questions at the start:** none known.

### Epic 2 — Pebble and the app shell

The look gets its own design step, as the handoff asked.

**2.1 Pebble foundations (S)**
- Copy onixplayer's tokens, base styles and fonts (Poppins) into Orbit, under one prefix:
  `--pebble-*`.
- Use the Tabler icons, as Stride does.

**2.2 Core building blocks (L)**
- Rebuild Stride's components in Angular, in priority order:
  1. Button, CloseButton and Icon
  2. TextInput, TextArea, Select, Checkbox, Switch, FormField and InputGroup
  3. Dropdown menu, Modal, Popover, Tooltip and Toast
  4. Tabs, Nav, Sidebar and ListGroup
  5. Card, Badge, Chip, Avatar, Stack, Grid, Divider, Skeleton and Spinner
- Give every one Stride's accessibility (roles, labels, keyboard), a spec and a test helper.

**2.3 Over-the-page pop-ups (M)**
- Port Neo's `PopupHost`: two reusable small windows, measure-then-place, and flipping at screen
  edges.
- Render Pebble's menu, dialog, suggestion and notice inside them.

**2.4 A Pebble catalog page (S)**
- An internal page that shows every building block in light and dark, for checking the look.

**2.5 The app shell (M)**
- Design the shell with the user: a title strip with tabs, a side strip for apps and parts, a status
  area and the window lock.
- It uses Pebble's matte grey (decided 20 November 2026).

**Done means:** the shell is approved by the user in the running app, in light and dark.
**Questions at the start:**
- What does the side strip hold?
- How does the user move between the browser and the built-in parts?

### Epic 3 — Browser

**3.1 Pages and tabs (L)**
- Port and split Neo's view manager into smaller pieces that email, calendar and agents can share.
- Tabs, windows, private windows, the address bar, zoom, and "reopen closed tab".

**3.2 Browser identity (M)**
- Port Neo's browser identity and per-site overrides.
- Add the `Sec-CH-UA` headers that Neo was missing.
- Avoid Neo's reload trick, which turns submitted forms into plain page loads.

**3.3 Sign-in pop-ups (M)**
- Show the address in every sign-in pop-up (the pilot had none, which is a phishing risk).
- Keep the link back to the opening page.
- Test sign-in with Google and Microsoft.

**3.4 Bookmarks and history (M)**
- Port Neo's bookmark tree and history, stored in SQLite.
- Search suggestions, and import and export.

**3.5 Site permissions (M)**
- Port Neo's prompts and per-site answers, shown through the over-the-page pop-ups.

**3.6 Session restore (S)**
- Port Neo's restore after a restart and its upgrade of old saved sessions.

**3.7 New tab page and tab tidying (M)**
- A new tab page.
- Pin, mute and group tabs.
- Clear browsing data.

**3.8 Certificate and error pages (S)**
- Clear error pages, built without the screen-script injection Neo used.

**3.9 Passkeys and phone sign-in (L, after signing)**
- Touch ID passkeys, once the app is signed.
- Research and build passkeys stored in iCloud Keychain and 1Password, and signing in with a phone.
  Electron doesn't offer these today, so this may need a small native helper.
- Until then, keep Neo's guard, which offers the other ways to sign in.

**Done means:** the user browses with Orbit day to day, including signing in to Google and Microsoft.
**Questions at the start:** which tab features matter most to you?

### Epic 4 — App dock

**4.1 Docked apps (M)**
- Each app gets its own sign-in, copied from the browser's cookies when it's docked (Neo's
  `copy-cookies.ts`).
- Rename, change the icon, mute and sign out.

**4.2 Unread counts (M)**
- Read the count from the page title, as Neo does, but also from the site's icon badge and its
  notifications, so counts are more reliable.

**4.3 Notifications (S)**
- Pass on the site's notifications. Clicking one brings its app forward.

**4.4 Browser mode and app mode (S)**
- Switch between them with one button, as in the pilot.

**Done means:** WhatsApp and Notion are docked, show unread counts and send notifications.
**Questions at the start:** which apps should be offered when a user docks their first one?

### Epic 5 — Downloads

**5.1 The download manager (L)**
- Pause, resume, stop and retry.
- Carry on after a crash.
- A downloads list stored in SQLite.
- Choose where to save, and warn about dangerous files.

**5.2 Downloads in the shell (S)**
- A downloads button with progress and a downloads page.

**Done means:** a large download survives quitting the app and carries on afterwards.

### Epic 6 — Email

**6.1 The pretend inbox (M)**
- A pretend email service, so everything can be built before the Microsoft app registration exists.

**6.2 Outlook.com (L)**
- Sign in with Microsoft, using the system's secure sign-in flow.
- Read, send, reply, forward, folders, flags and attachments, through Microsoft Graph.

**6.3 Mail screens (L)**
- A three-column layout: accounts and folders, a message list, and the reading pane.
- Writing new messages, search, and a unified inbox across accounts.

**6.4 Local cache (M)**
- A copy of recent mail on the computer, for speed and offline reading. It can be cleared at any
  time, and the mail itself stays in the account.

**6.5 Safe display (M)**
- Show email content in an isolated view, with outside images blocked until the user allows them.
- Treat every link as untrusted.

**6.6 Microsoft 365, then Gmail (L, after the first release)**

**Done means:** the user reads and answers their Outlook.com mail in Orbit every day.
**Questions at the start:** layout preferences, such as conversation view or one message per line.

### Epic 7 — AI engine

**7.1 Providers (M)**
- Borrow Studio's harness protocol and host, the AI SDK harness, the Claude harness and the pretend
  AI harness for tests.

**7.2 Connections and keys (S)**
- Port Studio's connection settings and key storage.

**7.3 Local AI (M)**
- Port Studio's Ollama install, model download and model list.

**7.4 Action lists (M)**
- One short list of actions per part, such as "add event", "create to-do" or "open tab".
- Each action has a name, a description and a checked input shape. Any agent can use any part's
  actions.

**7.5 Approvals (M)**
- Rework Studio's tool policy so its limits are by data (this inbox, this calendar, this site)
  instead of by project folder.
- Sending, deleting, booking, paying and sharing always ask the user, and can't be set to "always
  allow".

**7.6 Activity log and usage (S)**
- Port Studio's activity log and token counting. Show costs where the provider reports them.

**7.7 Untrusted content (M)**
- Mark email and web page text as untrusted when it reaches an agent, so hidden instructions can't
  trigger actions on their own.

**Done means:** an agent can be connected to any provider and run an action, which the user then
approves.
**Questions at the start:** which provider do you want set up first?

### Epic 8 — Agents

**8.1 How agents wake (M)**
- Agents wake on events in their own part (a new email, the user asking) and never watch everything.

**8.2 One suggestion per thing (M)**
- Each suggestion is tied to the thing it's about, such as one meeting invite. The same thing seen
  in two parts produces one prompt, not two. This is a proposal, to be confirmed when the epic
  starts.

**8.3 The email agent (L)**
- Summarise threads and draft replies.
- Spot spam and phishing.
- Spot meeting links and offer "Add this to your calendar?".

**8.4 The browser agent (L)**
- Research tasks that open the results as tabs.
- Summarise a page and compare tabs.
- Fill forms with the user's approval.
- Save to notes or to-dos.

**8.5 Calendar, to-do and notes agents (M, thin)**
- Basic actions only for the first release.

**8.6 Out-of-scope answers (S)**
- An agent says when a question isn't its job, and opens a browser tab with an answer.

**Done means:** the email and browser agents help with the user's real mail and browsing.

### Epic 9 — Calendar (thin for the first release)

**9.1 Microsoft calendars (M)** through Microsoft Graph, sharing email's sign-in.

**9.2 iCloud calendars (M)** through CalDAV, with an app-specific password.

**9.3 Calendar screens (M)** day, week and month views, plus creating and changing events.

**Questions at the start:** which views matter for the first release?

### Epic 10 — To-dos (thin for the first release)

**10.1 Orbit's own lists (M)** stored in SQLite, working offline.

**10.2 Link a list to Apple Reminders (M)**
- Apple Reminders has no web interface, so this needs a small Mac helper.
- The link is optional, so it doesn't block Windows or Linux.

**10.3 Export and move between services (S)**

**Questions at the start:**
- Confirm that Alexa lists really are closed to outside apps.
- One outside service per list: which ones first?

### Epic 11 — Notes (thin for the first release)

**11.1 Orbit's own notes (M)** using the Milkdown editor from Studio.

**11.2 One-off import of existing files (S)**

**11.3 Notion import (M, later)**

**Questions at the start:** keep notes in Orbit's database, or as files in a folder you choose?

### Epic 12 — Windows and Linux (after the first release)

- Build, sign and package for both.
- Check every Mac-only piece (the Reminders helper, passkeys, the glass look).
- Add both to CI.

### Epic 13 — Torrents (later, switched on by the user)

- Kept separate and off by default.
- Before going public, decide how to handle antivirus warnings, company networks and controls for
  uploading in the background.

### Maybe later

- Tor windows.
- An Orbit sync service.
- A Notion import for to-dos.

---

## 4. Order of work

| Step | What | Result |
|---|---|---|
| 0 | This plan | Reviewed by the user, then put onto GitHub as a project |
| 1 | Epic 1 (except signing), 2.1–2.3 | A secure, tested, empty Orbit window in Pebble |
| 2 | Epic 2 (shell), 3.1–3.6, 4 | Day-to-day browsing and docked apps |
| 3 | Epic 5, 3.7–3.8 | The browser is complete enough to replace the current one |
| 4 | Epic 6 (Outlook.com) | Daily email in Orbit |
| 5 | Epics 7 and 8.1–8.4 | Email and browser agents |
| 6 | Epics 9–11 (thin), 8.5 | **First release** |
| 7 | 1.7 signing and updates, 3.9 passkeys | Once the Apple developer identity exists, ideally before going public |
| 8 | 6.6, Epics 12 and 13 | After the first release |

Signing could move earlier: it unlocks automatic updates and Touch ID passkeys as soon as it's done.

## 5. The first overnight build

1. Commit this plan to the local repo. It goes onto GitHub after the morning review.
2. Epic 1 (without signing), and Pebble foundations and core building blocks (2.1–2.3).
3. A start on the browser (3.1).
4. Commit each finished piece, and never push.

## 6. Needed from the user

- **Network access** to `registry.npmjs.org` and `github.com`, under Settings > Artificial
  Intelligence > Security & Permissions.
- **A Microsoft app registration** for Outlook.com, before step 4.
- **An Apple developer identity**, for signing, updates and Touch ID passkeys.
- **A run-through in the real app** at each step, because the AI can't start Electron inside its
  sandbox.

## 7. Open questions

These are kept here and asked when the epic they belong to starts:

- **The shell:** what the side strip holds (Epic 2).
- **One prompt per thing:** confirm the proposal in 8.2 (Epic 8).
- **Alexa lists:** confirm that outside access ended (Epic 10).
- **Where notes live** (Epic 11).
- **Torrents:** when, and how much (Epic 13).
- **Device sync:** whether Orbit ever runs its own sync service.

## 8. Sources

- **The handoff:** `handoff.md`, dated 20 November 2026.
- **Neo:** `onixlabs-neo-browser-electron`, `feature/browser` at `d1c291e`. Its `context.md` is
  accurate; its `todo.md` is out of date.
- **Studio:** `onixlabs-studio`, for the AI harnesses, keys, approvals, logging, tests and CI.
- **Pebble:**
  - The reference components are in `onixlabs-stride` (`OnixLabs.Stride.Applications.DesignSystem`).
  - The tokens to copy are onixplayer's `src/styles/pebble/` in `onixlabs-media-player`.

---

## 9. Progress

_Status on 21 November 2026, after the eight parts were built side by side and integrated, brought
up to date after the everyday journeys were run end to end. Every item below is proven by unit
tests; the everyday journeys of each part (listed under "End-to-end tests" below) are also proven by
Playwright driving the built app in Electron, in a Linux container. Live accounts (Microsoft,
Google, iCloud) and real AI services are still untried._

**End-to-end tests.** `npm run test:e2e` builds Orbit and runs the whole Playwright suite in a Linux
container on a virtual display (Docker must be running), so no window opens on screen; arguments
after `--` go to Playwright (`npm run test:e2e -- e2e/mail-journeys.e2e.ts -g invitation`).
`npm run test:e2e:local` runs the same suite on this computer, with real windows that take the
focus. `npm run capture:screens` saves screenshots of every screen to `test-results/shots/`. The
`*-journeys.e2e.ts` files walk each part's everyday journeys against local test web servers, the
pretend mail account and the echo AI provider (which calls an action when told `call <action>
<input>`), so the suite needs no network.

### Status by epic

| Feature | Status | Notes |
|---|---|---|
| **1 Foundations** | | |
| 1.1 Project set-up | Done | Electron 45, Angular 22, esbuild, strict TypeScript and ESLint, Prettier |
| 1.2 Secure window baseline | Done | Sandbox, `WindowFactory`, `app://orbit` with a CSP, refused permissions and navigation |
| 1.3 Checked messaging bridge | Done | zod contracts on both sides, sender checks |
| 1.4 Storage | Done | SQLite on its own thread, per-part migrations, settings, encrypted secrets |
| 1.5 Logging | Done | Secrets hidden in every line; rotating file when packaged |
| 1.6 Tests and CI | Done | Vitest both sides; the Playwright suite runs in a Linux container (`npm run test:e2e`) |
| 1.7 Packaging, signing, updates | Partial | The release workflow signs, notarises and drafts a release (#78); its first dry run passed on 23 Dec 2026. Automatic updates are built (#79). Nothing is released yet, so an update hasn't been tried for real |
| 1.8 Shared app services | Partial | Notifications per part and light/dark/system themes; user-editable shortcuts; the setup wizard on a first start (#77) |
| **2 Pebble and the shell** | | |
| 2.1 Pebble foundations | Done | |
| 2.2 Core building blocks | Done for what the parts use | Not checked item by item against Stride's list |
| 2.3 Over-the-page pop-ups | Done | Neo's `PopupHost` with Pebble menus, dialogs, suggestions and notices |
| 2.4 Catalog page | Done | `/catalog` |
| 2.5 App shell | Done, not approved | Title strip, side strip, dock strip, approval tray, downloads button; needs the user's review in light and dark |
| **3 Browser** | | |
| 3.1 Pages and tabs | Done | Pin, mute, duplicate, reopen, reorder, find, zoom, private windows, window lock |
| 3.2 Browser identity | Done | Client hints, per-site overrides by header |
| 3.3 Sign-in pop-ups | Done, untested live | Google and Microsoft sign-in not tried for real |
| 3.4 Bookmarks and history | Done | Including HTML import and export, address suggestions |
| 3.5 Site permissions | Done | |
| 3.6 Session restore | Done | Reads Orbit's and Neo's saved sessions |
| 3.7 New tab page and tidying | Partial | New tab page, pin, mute, clear data; tab groups not built |
| 3.8 Error pages | Done | |
| 3.9 Passkeys | Not started (guard only) | Waits for signing |
| **4 App dock** | Done | 4.1–4.4: own sessions with copied cookies, unread counts, notifications, ⇧⌘M |
| **5 Downloads** | Done | 5.1 and 5.2; private-window downloads leave with the window |
| **6 Email** | | |
| 6.1 Pretend inbox | Done | Every fresh data folder starts with it |
| 6.2 Outlook.com | Built, untested live | Graph provider and sign-in; needs the user's Entra app registration |
| 6.3 Mail screens | Done | Three columns, unified inbox, search, compose; to-do, note and invitation buttons |
| 6.4 Local cache | Done | |
| 6.5 Safe display | Done | |
| 6.6 Microsoft 365, then Gmail | Built ahead, untested live | `common` authority covers 365; Gmail provider written |
| **7 AI engine** | | |
| 7.1 Providers | Done, differently | Anthropic, OpenAI-compatible and Ollama in the main process behind `ModelProvider`, not Studio's separate harness processes |
| 7.2–7.7 | Done | Connections and keys, Ollama install, action lists, approvals, activity and usage, untrusted content |
| **8 Agents** | | |
| 8.1 How agents wake | Done | Mail, calendar, to-dos and notes wake on their own events; the browser agent only when asked |
| 8.2 One suggestion per thing | Done | By `subjectKey` |
| 8.3 Email agent | Done, untested with a model | Prompts and actions; quality unknown until a real model runs |
| 8.4 Browser agent | Partial | Research tabs, summaries, saving to notes and to-dos; no form-filling action |
| 8.5 Calendar, to-do, notes agents | Done (thin) | |
| 8.6 Out-of-scope answers | Done | `browser.search-web` |
| **9 Calendar** | | |
| 9.1 Microsoft calendars | Built, untested live | |
| 9.2 iCloud calendars | Built, untested live | CalDAV with an app-specific password |
| 9.3 Calendar screens | Done | Day, work week, week, month, agenda; invitations accepted from mail too |
| **10 To-dos** | | |
| 10.1 Orbit's own lists | Done | |
| 10.2 Apple Reminders link | Partial, untested live | Through `osascript` (JXA), not a native helper; also a Microsoft To Do link |
| 10.3 Export and move | Done | JSON, CSV, Markdown |
| **11 Notes** | | |
| 11.1 Orbit's own notes | Done, differently | A live-preview editor on CodeMirror 6 (#69), not Milkdown: the Markdown stays as typed and its symbols hide off the caret's line |
| 11.2 Import files | Done | |
| 11.3 Notion import | Done | The .zip or its folder |
| **12 Windows and Linux** | Not started | |
| **13 Torrents** | Not started | |
| **Integration** (21 November) | Done | Start order checked, mail ↔ calendar/to-dos/notes, browser → notes/to-dos, wake and untrusted rules, Ask buttons, session unregistering, menu extension point, shell layout, one Settings page, e2e harness |
| **Neo's last features** (21 November) | Done | Ported so Neo can be deleted: screen sharing (system picker on macOS 15, else Orbit's; always asks), the page menu's link, image, spelling and editing items and View Page Source (⌥⌘U), Move Tab to New Window (reopens the tab) and Close Tabs to the Right, the docked-app icon menu, editable per-site User-Agent rules (Settings › Browser › Site compatibility), suggestions from the chosen engine, the hovered link's address and the zoom readout, the list of all tabs, the resizable side panel (width and folded sections kept), a docked app as the title strip's only tab, "Web pages follow Orbit's theme", and Import from Neo; Neo's constraints, permissions, shortcuts and build tips are in `architecture.md` |

**Known gaps to decide on:** none open from the journeys. (Web pages now step aside while the
window's own popovers, dialogs, menus and the approval tray are open; ⌘N makes something new in the
part showing; the search engine, and whether new tabs show the home page, can be chosen in
Settings › Browser.)

### Morning checklist

1. **Install and run.** `npm install` (if Electron didn't download, `npx install-electron`), then
   `npm start`. Check the window: the macOS buttons clear of the tabs, the title strip (tabs,
   downloads button), the side strip (parts, Mail's unread badge, the dock, Settings), light and dark
   (Settings › Appearance).
2. **Browser.** Type an address and a search; open, switch, pin and close tabs; ⌘T, ⌘W, ⇧⌘T, ⌘L,
   ⌘1–9 and ⌘F while a page has the keyboard; the browser menu and a right-click menu appear over
   the page in the right place; a camera prompt; a private window; sign in to Google and Microsoft
   in their pop-ups; the browser menu's "Save Page to Notes" and "Add Page as To-do"; quit and
   reopen to see the windows restored.
3. **Dock.** Dock WhatsApp Web or Notion from the side strip; check its unread count and a
   notification; ⇧⌘M between browser and app mode; remove it.
4. **Downloads.** Download a large file, quit during it, reopen and carry on; try an `.dmg` to see
   the warning; Settings › Downloads shows the folder.
5. **Mail (pretend inbox).** Open Mail: the pretend inbox is there. Open "Design sync": Join Google
   Meet, Add to calendar, then Accept (it says a reply is sent; the reply appears in Sent). Make a
   to-do and a note from "Dinner on Saturday?" and find them in To-dos and Notes. Click a link (it
   opens a tab). File › New Message (⌥⌘N).
6. **Connect Outlook.com.** Settings › Accounts › Sign-in setup shows the steps: in Microsoft Entra
   › App registrations, New registration named Orbit, "Accounts in any organizational directory and
   personal Microsoft accounts", redirect URI Public client/native `http://localhost`; copy the
   Application (client) ID into Settings and save; then Add Microsoft and sign in in your browser.
   If sign-in says a client secret is needed (AADSTS7000218), turn on "Allow public client flows"
   under Authentication. Your mail, calendars (Calendar) and Microsoft To Do lists (To-dos › list
   settings) then appear.
7. **Calendar.** Week and month views, drag to create and move an event, a reminder notification;
   add an iCloud calendar with an app-specific password if you use one.
8. **To-dos and notes.** Quick add ("Call mum tomorrow 5pm !high"), a due reminder; a note with a
   `[[link]]`, an image, the trash; import a folder of Markdown or a Notion export.
9. **Connect an AI.** Assistant › Connections: add Claude (Anthropic key), ChatGPT (OpenAI key) or
   Ollama (install it there, then pull a model); test the connection, then Assistant › Agents to
   switch an agent on and give it the connection. Ask the Mail agent (the Ask button in Mail's
   header opens it in a panel beside the email; View › Show Assistant Panel, ⌥⌘A, from anywhere) to
   summarise the inbox; ask it to send something and approve or refuse it in the title
   strip's approval tray. Check Rules, Activity and Usage.
10. **Menus.** Go › Browser…Assistant (⌃1–⌃6), Downloads (⌥⌘L), Settings… (⌘,).
11. **End-to-end tests.** `npm run test:e2e` builds and drives the real app in a Linux container
    with no window on screen (Docker required); `npm run test:e2e:local` opens real windows.
