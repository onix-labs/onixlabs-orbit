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
- Sign and notarise the app, once the Apple developer identity exists.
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

### First overnight build (20–21 November 2026)

**Done and committed (nothing pushed):**

- **1.1 Project set-up.** Electron 45, Angular 22, esbuild, strict TypeScript and ESLint, Prettier.
- **1.2 Secure window baseline.** Sandbox, one window factory, `app://orbit` with a content security
  policy, refused permissions and navigation, HTTPS-only external links.
- **1.3 Checked messaging bridge.** zod contracts checked on both sides, sender checks, typed
  `window.orbit`.
- **1.4 Storage.** SQLite on its own thread with migrations; settings; encrypted secrets.
- **1.5 Logging.** Secrets hidden in every line; batched, rotated log file when packaged.
- **1.6 Tests and CI.** Vitest for both sides (31 screen and 78 main-process unit tests), Playwright tests that drive the real
  app, and a GitHub Actions workflow. The Playwright tests are written but not yet run (see below).
- **1.7 (part).** electron-builder settings for an unsigned `.dmg`. Signing and updates wait for the
  Apple developer identity.
- **2.1 Pebble foundations.** Tokens, fonts and mixins from onixplayer; Tabler icons.
- **2.2 (start).** Button, Icon, Card and SegmentedControl.
- **2.5 (first pass).** The shell: drag strip, side strip of parts, placeholders for the parts not
  built yet, and a settings page with the colour scheme.
- **3.1 (start).** Tabs, the address bar, back, forward, reload and stop, with pages drawn by the main
  process.
- **3.2 (part).** `Sec-CH-UA` client hints that match Orbit's User-Agent, sent with every secure
  request.

**Not yet checked in the running app.** The AI's sandbox can't start Electron, so everything above
passes its tests but hasn't been seen running. Morning checklist:

1. `npm install` (or `npx install-electron` if Electron didn't download), then `npm start`.
2. The window opens on the browser with DuckDuckGo loaded in a rounded page area.
3. Type an address and a search; open, switch and close tabs; back, forward and reload.
4. Settings: switch between light, dark and match system; restart and check it's kept.
5. `npm run test:e2e` runs the Playwright tests in the real app.

**Next:** 2.3 over-the-page pop-ups (needed before any menu can show over a page), 3.3 sign-in
pop-ups with an address bar, and the rest of 2.2. Paused here on purpose, so the foundation is seen
running before more is built on it.

### Browser build (20–21 November 2026, branch of its own)

**Done and committed (nothing pushed), all proven by unit tests; not yet seen running:**

- **2.3 Over-the-page pop-ups.** Neo's `PopupHost` with zod-checked contracts, its own preload, and a
  `/popup` route drawing Pebble menus, dialogs, suggestions and notices.
- **3.1 Tabs and windows.** Pin, mute (with an audible marker), duplicate, reopen closed, drag to
  reorder, close others, ⌘T/W/⇧T/L/R/[ ]/1–9/F through the application menu, find in page with a count,
  zoom per site (kept), the new tab page, page and tab context menus, new and private windows, and
  Neo's window lock.
- **3.2 Identity.** Per-site User-Agent overrides, by header, without Neo's reload trick.
- **3.3 Sign-in pop-ups** as real windows with a read-only address strip.
- **3.4 History and bookmarks** in SQLite, a history page, a bookmarks page, a bookmarks bar, the
  side panel's tree, HTML import and export, and address bar suggestions over the page.
- **3.5 Permissions** asked over the page, remembered per site, and a site permissions page.
- **3.6 Session restore**, reading Orbit's and Neo's saved sessions; private windows never saved.
- **3.7 (part)** New tab page, pin, mute, clear browsing data. Tab groups are not built.
- **3.8 Error and certificate pages** drawn by Orbit.
- **3.9 (guard only)** Neo's passkey guard with a notice over the page.
- **2.5 (part)** The tabs moved into the title strip; a collapsible side panel in the browser.
- **Actions** for agents: open, list, read, search, close, bookmark.

**Check in the running app:** the menus and suggestions appear over the page in the right place and
size; a Google and a Microsoft sign-in pop-up open with the address strip and finish; WhatsApp Web
loads; a camera prompt appears over the page; Cmd+W, Cmd+Shift+T, Cmd+1–9 and Cmd+F work while a page
has the keyboard; quit and reopen restores the windows.

