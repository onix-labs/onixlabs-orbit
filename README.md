![ONIX Labs](https://raw.githubusercontent.com/onix-labs/onixlabs-website/refs/heads/main/OnixLabs.Web/wwwroot/onixlabs/images/logo/logo-full-light.svg 'ONIX Labs')

# ONIXLabs Orbit

[![CI](https://github.com/onix-labs/onixlabs-orbit/actions/workflows/ci.yml/badge.svg)](https://github.com/onix-labs/onixlabs-orbit/actions/workflows/ci.yml)

ONIXLabs Orbit is a free desktop **home for everything you do online**. It brings a web browser with
an app dock, email, a calendar, to-dos and notes together in one window, and links them with **AI you
bring yourself**, from any provider or running on your own computer.

Each part is a proper application in its own right, and they know about each other: an invitation in
your mail goes straight onto your calendar, a message or a web page becomes a to-do or a note, and an
agent in each part can help with what is there, asking before it does anything that matters. Your mail
and calendars stay in your own accounts, your to-dos and notes stay on your own computer, and there is
no Orbit cloud in between.

> [!WARNING]
>
> **The application is under active development.**
>
> Layouts and features move quickly, and builds are unsigned and for macOS only for now.

## Highlights

### The Browser

A full browser on Chromium. Tabs can be pinned, muted, searched and **moved between windows with the
page still running**; ones you have not looked at for a while go to sleep, and everything comes back
after a restart with its history. The address bar completes as you type and switches to a tab you
already have open, and **keyboard shortcuts are yours to change**.

**Ads and trackers are blocked** by a blocker built into Orbit, with a shield that counts them and
turns it off for a site. Orbit **saves and fills in passwords**, blocks pop-ups, can hold back other
sites' cookies and insist on secure connections, and asks before a site uses your camera, microphone,
location or screen. There is a **reader view**, full-screen video, PDFs in the tab, private windows,
and a download manager that carries a large download on after you quit. Bookmarks and history can be
brought over from Chrome, Edge, Brave, Arc, Vivaldi and Firefox.

### The App Dock

Dock the websites you use as apps, and each gets **its own sign-in**, its own page and its own place
in the side strip, with **unread counts** and notifications. Switch between the browser and your apps
with one shortcut.

### Mail

Mail works with **Outlook.com and Microsoft 365**, **Gmail**, **iCloud**, and any other account over
**IMAP and SMTP**, together in one inbox or one account at a time. Write with formatting, pictures,
attachments and signatures; drafts save themselves, and a message that fails to send is never lost.
Reach and search the whole mailbox rather than the last few weeks, sort many messages at once, and
snooze, pin, schedule or undo. It keeps working **without a connection** and catches up afterwards.

Messages are shown in a sealed-off frame with **remote pictures held back** until you ask, and links
show where they really go.

### Calendar

Day, week, month and agenda views over **Microsoft**, **Google** and **iCloud** calendars, subscribed
`.ics` feeds, and calendars kept on your computer. Repeating events can be as particular as you like,
changed for one occurrence, for this and the following ones, or for all, and they stay right across
**time zones and clock changes**. Invitations can be answered here or from mail, changes made offline
are sent later, and when a change clashes with the account's copy **Orbit asks you** rather than
dropping one.

### To-dos and Notes

To-dos understand what you type, so "Call mum tomorrow 5pm !high" sets the date, time, priority and
reminder. They repeat, hold steps and tags, and any list can be linked to **Apple Reminders** or
**Microsoft To Do**.

Notes are **Markdown**, with notebooks, tags, pictures, full-text search, saved versions, and
`[[links]]` that survive a rename. Both are **backed up automatically**, and notes can also be kept as
plain files in a folder you choose, such as one in iCloud Drive.

### The Assistant

Every part has **its own agent**, switched on when you want it and given the provider you choose:
**Claude**, **ChatGPT**, **Gemini**, **Grok**, **DeepSeek**, any OpenAI-compatible service, or
**Ollama** on your own computer, which Orbit can install for you.

It is **safe by design**. Agents suggest and you approve: sending, deleting, booking, paying and
sharing always ask. Text from email, web pages, notes and invitations is treated as untrusted, so
hidden instructions cannot act on their own, and every action and its cost is recorded.

### Security

Orbit opens any website and shows mail written by strangers, so it is built to keep both away from
everything else. Pages run in Chromium's sandbox with no access to Orbit, every message between
Orbit's screens and its background process is checked, secrets are locked with your computer's own
secure storage, and **every new feature carries its own security tests**. The
[security plan](docs/security/plan.md) and the [audits](docs/security) say what is done and what is
not.

### On the way

Orbit is a beta, and some of what it will be is still being built. Named here so you know what is
coming rather than discovering it missing:

- **A notes editor that shows formatting as you write**, rather than beside it.
- **Meetings**: video links, and seeing when other people are free.
- **A fuller assistant**: formatted answers, and a view of what you are looking at.
- **Signed releases and automatic updates**, which passkeys also wait for.
- **Windows and Linux.**

> [!WARNING]
>
> **Orbit is a beta, and some of it is untried.**
>
> Orbit is tested against stand-ins for the mail, calendar, to-do and AI services it connects to;
> most have not yet been tried with real accounts. Anything you hit is worth
> [reporting](https://github.com/onix-labs/onixlabs-orbit/issues/new): it is the fastest way to get it
> fixed.

## Technology Stack

| Area      | Technology                                                             |
| --------- | ---------------------------------------------------------------------- |
| Shell     | Electron 45 (main + preload in TypeScript, esbuild-bundled)            |
| UI        | Angular 22 — standalone components, **zoneless**, signals              |
| Design    | Pebble, ONIXLabs' design system, with Phosphor icons                   |
| Language  | TypeScript 6                                                           |
| Storage   | SQLite (`node:sqlite`, on its own thread)                              |
| Messaging | Contracts checked on both sides with Zod                               |
| Mail      | Microsoft Graph, Gmail API, ImapFlow, Nodemailer, DOMPurify            |
| Calendar  | Microsoft Graph, Google Calendar API, CalDAV, iCalendar                |
| Browser   | Ghostery's ad blocker engine, Mozilla Readability                      |
| AI        | Anthropic, OpenAI and OpenAI-compatible APIs, Ollama                   |
| Testing   | Vitest (unit), Playwright (E2E)                                        |
| Quality   | ESLint (typed rules) + Prettier                                        |
| Packaging | electron-builder                                                       |

## Getting Started

### Prerequisites

- **Node.js 24** (the version is in `.nvmrc`) and npm.

- **Docker**, for the end-to-end tests only.

- Xcode's command line tools, optionally: packaging uses them to build the small helper that gives
  websites your location. Without them it is left out.

### Install

Install the dependencies from the repository root. A `postinstall` step then downloads Electron; if
that fails, run `npx install-electron`.

```bash
npm install
```

### Run (Development)

This is the command you will use most. It builds the Electron main and preload bundles, serves the
Angular screens with live reload at `http://localhost:4400`, and launches the app pointed at them.
`ELECTRON_RUN_AS_NODE` must be unset.

```bash
npm start                # run with live-reloading screens
npm run start:prod       # build everything, and run the built app
```

To connect real accounts and AI services, see
[docs/connecting-services.md](docs/connecting-services.md). Without any, Mail starts with a pretend
inbox to look around in.

### Build & Package

Building is done in two halves — the Angular screens and the Electron main and preload bundles — and
packaging wraps the result into an unsigned `.dmg` and `.zip` in `release/`, one download for
Apple-chip and Intel Macs. CI keeps the same files as its `orbit-macos` artifact.

Releases are signed and notarised on GitHub instead, by the **Release** workflow, started by hand: its
first lines ([release.yml](.github/workflows/release.yml)) say how. A released Orbit then updates itself:
it asks GitHub for the newest version every few hours, sending nothing about you, and puts it in when you
next quit. **Settings › General** turns that off.

```bash
npm run build            # build the screens, then type-check + bundle main and preload
npm run build:electron   # main and preload only
npm run package          # package for macOS
```

### Test, Lint, and Format

`npm run check` runs the same checks CI does before its end-to-end tests, so it is worth running
before opening a pull request.

```bash
npm run check            # format check, lint, build, and both unit suites
npm test                 # unit tests for the screens and Pebble (Vitest, through the Angular CLI)
npm run test:main        # unit tests for the main process, preload and shared code (Vitest)
npm run test:e2e         # end-to-end tests (Playwright) in a Linux container, with no window on screen
npm run test:e2e:local   # the same on this computer, in real windows that take the focus
npm run capture:screens  # screenshots of every screen, light and dark, to test-results/shots
npm run lint             # ESLint
npm run format           # Prettier (write)
```

Arguments after `--` go to Playwright: `npm run test:e2e -- e2e/mail.e2e.ts -g invitation`. Each test
starts Orbit with its own throwaway data folder, and an echo stands in for AI services. The container
keeps its own `node_modules` in a Docker volume, reinstalled only when `package-lock.json` changes.

## Project Structure

The code is organised first by the process it runs in, then by part, so work on one part stays in
folders of the same name on each side. Nothing in `shared` imports Electron or Node, which is what
lets all three processes rely on it.

```
src/
  main/                 Electron's main process
    accounts/           Signing in to Microsoft, Google, iCloud and other accounts
    ai/                 Providers, agents, approvals, usage
    app/                The composition root: starts every part in order
    backup/             Backups and restore
    browser/            Tabs, sessions, permissions, blocking, passwords, history
    calendar/           Providers, sync, reminders
    dock/               Docked apps
    downloads/          The download manager
    mail/               Providers, sync, sending, the local copy
    notes/              Storage, search, import and export
    todos/              Lists, reminders, links to other services
    ipc/ security/ storage/ …   What every part stands on
  native/               The Mac location helper (Swift)
  preload/              The typed, checked bridge between the screens and the main process
  renderer/             The Angular screens: the shell, and one folder per part under app/features
  pebble/               Pebble: tokens, fonts and building blocks
  shared/               Contracts, models and pure functions, used by every process
  testing/              Test helpers
docs/                   The plan, architecture, security and how-to guides
e2e/                    Playwright end-to-end suite
```

Screens reach the main process only through the checked bridge, and never touch Node directly. The
[architecture guide](docs/architecture.md) explains how the parts fit together,
[adding a part](docs/adding-a-part.md) walks through making a new one, and the
[plan](docs/plan.md) records what is being built and why.

## Contributing

Bug reports and feature requests are welcome in
[Issues](https://github.com/onix-labs/onixlabs-orbit/issues), which is also where the planned work is
listed. A change is ready when `npm run check` and the end-to-end tests pass, and when a new feature
brings its own security tests.

## License

Copyright 2026 ONIXLabs. Licensed under the [Apache License 2.0](LICENSE), and so is anything you contribute.
The licence does not cover the ONIXLabs and Orbit names and logos.

Orbit is built on other open source software, under its own licences: a packaged Orbit carries them all,
in **Settings › About**. See [NOTICE](NOTICE) for the parts kept in this repository.
