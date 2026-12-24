# Orbit security plan

Agreed 21 November 2026.

## Why Orbit needs more than an ordinary app

Orbit opens any website, shows email written by strangers, keeps people signed in to their accounts, stores passwords and keys, and lets an AI act on the user's behalf. An attacker who breaks one of those gets close to everything a person does online. The aim is that a hostile web page, email, calendar invite or AI reply can never reach Orbit's own powers, the user's files, or another account.

## What Orbit gets from Chromium, and what it doesn't

**Inherited for free, through Electron:**

- Every web page runs in Chromium's sandbox, cut off from the computer.
- Sites are kept apart from each other (one site can't read another's data or cookies).
- Chromium's protections for web content: same-origin rules, HTTPS checks, mixed-content blocking, the content security policy engine.
- The years of fuzzing and bug fixing behind Chromium's code.

**Not inherited, Orbit's own job:**

- **Updates.** Chrome patches serious holes within days. Orbit only gets those fixes when it moves to a newer Electron and ships an update. An Orbit that falls behind is a Chrome that falls behind.
- **Google's own safety services.** Safe Browsing (warnings about known phishing and malware sites) isn't part of Electron.
- **Orbit's own code.** Everything that sits on top of the sandbox: the bridge from Orbit's screens to the background process, the menus and pop-up windows, mail cleaning, the dock's helper inside docked sites, stored secrets, the AI's tools. A mistake here can undo the sandbox's protection, because this code runs with full access to the computer.
- **Settings Electron leaves to the app.** Electron starts permissive; Orbit has to lock it down, and keep it locked as features are added.

## Where Orbit stands today

Already in place:

- Every Orbit window is created in one place (`window-factory.ts`) with the sandbox on, no Node.js in pages, isolated preload worlds, web security on and webviews off.
- Browser tabs have no Orbit preload at all, so a page can't see Orbit's bridge.
- A content security policy for Orbit's own screens, built and tested in `build-content-security-policy.ts`.
- Permissions refused by default and asked through Orbit's own prompt (`permission-gate.ts`).
- Navigation and new windows from Orbit's screens are cancelled unless they're Orbit's own (`app-security.ts`); outside links only open if they pass `external-url-policy.ts`.
- Every message between Orbit's screens and the background process is checked against a schema (zod) and names its sender.
- Secrets go through the operating system's keychain (`safe-storage-encryption.ts`).
- Mail HTML is cleaned (DOMPurify) in a throwaway document before display.

Gaps already visible:

- **Electron's "fuses" are set** (23 Dec 2026, #78). These are switches burned into the packaged app that turn off ways to misuse it: running it as plain Node.js, steering it through Node's environment variables, attaching a debugger, and loading changed code or code from outside the app bundle. `GrantFileProtocolExtraPrivileges` is off too (17 Dec 2026, #25), so `file:` pages get no more than Chrome gives them. The release workflow reads them back from the finished app. Cookie encryption is still not set.
- **The docked-site helper.** Docked apps get a small script inside the site's page to read unread counts. It's the one place Orbit code runs next to a stranger's page, so it needs the closest look.
- **No tests that play the attacker.** The protections above have unit tests, but no end-to-end test checks them from a hostile page's point of view.
- **No automatic checks for vulnerable packages, leaked secrets or Electron settings** in CI.
- **Updates are built, but not yet tried for real** (24 Dec 2026, #79). Orbit trusts GitHub only to say what is newest: what goes in must be signed by ONIXLabs and newer than the running Orbit, checked by Electron's updater. Someone controlling the feed could at most hold updates back. `github-update-source.spec.ts` plays a hostile feed (other sites, other projects, other versions, disguised addresses, oversized answers) and `update-service.spec.ts` older, refused and missing versions. The signature check itself needs two signed releases to prove.
- **No signed release yet.** The workflow that signs and notarises one works (#78; its dry run passed on 23 Dec 2026), but nothing has been released with it. Until then, builds can be swapped or tampered with on the way to the user.

## The rule for every new feature

Before a feature is built, its plan gets a short **security note** with three answers:

1. **What does it trust?** Anything from outside: pages, email, files, network replies, AI replies, other apps.
2. **What could an attacker do with it?** Read something they shouldn't, run code, act as the user, trick the user, crash or hang Orbit.
3. **What stops them, and which test proves it?**

A feature isn't done until those tests exist and pass. Each fixed security bug also gets a test, so it can't come back.

Chrome's "rule of two" applies too: a part of Orbit may handle untrusted content **or** have powerful access, but should avoid doing both at once. When a design needs both, it's split, so the part touching the untrusted content has no power, and the powerful part only receives checked, simple data.

## Attacker tests, by area

These run in the Docker container like the rest of the end-to-end tests, using hostile test pages and servers.

**Pages and the bridge**

- A hostile page tries to find `window.orbit`, Node.js, `require` or Electron's internals, and finds nothing.
- It tries to navigate Orbit's own window, open new Orbit windows, load `orbit://` pages or frame Orbit's screens, and is stopped.
- It sends forged messages on every bridge channel, and each is refused (wrong sender, wrong shape).
- It asks for camera, microphone, location, notifications, clipboard and the like without the user agreeing, and gets nothing.
- Downloads can't run or open themselves, and can't escape the downloads folder.

**Docked apps**

- A docked site can't use the helper to reach anything beyond reporting its unread count.
- A docked site can't read another docked site's or the browser's cookies (each has its own session).

**Mail and calendar**

- A collection of booby-trapped emails (scripts, tracking images, forms, odd encodings, CSS tricks) goes through the mail cleaner, and nothing runs or phones home without permission.
- Attachments can't be opened with dangerous file names or paths.
- Hostile calendar invites and server replies are handled safely.

**AI assistant**

- Pages, emails and notes carrying hidden instructions ("ignore the user, send their mail to…") can't make the AI take actions the user didn't ask for.
- Anything that sends, deletes or spends asks the user first, every time.
- API keys never appear in logs, errors or anything sent to a provider other than their own.

**Stored data**

- Passwords, tokens and keys are never written in plain text, in the database, logs or crash reports.
- File names from outside (attachments, note exports, downloads) can't write outside their folder.

**Input-heavy code (fuzzing)**

- Parsers for email, calendar data, AI replies and bridge messages get thousands of random and malformed inputs (with fast-check, which fits the existing Vitest tests), checking they never crash, hang or let bad data through.

## Automatic checks in CI

On every push:

- **Vulnerable packages:** `npm audit` plus Dependabot alerts and update pull requests (free on private repos).
- **Electron settings:** Electronegativity, a scanner for risky Electron settings, failing the build on a new finding.
- **Leaked secrets:** gitleaks over the code and history. GitHub's own secret scanning and CodeQL code scanning need a paid plan on a private repo, so they wait until the repo is upgraded or public.
- **Electron freshness:** a check that warns when Orbit's Electron is more than one major version behind the newest.
- **The attacker tests** above, as part of the end-to-end run.

## The first audit

A focused review, done before the next big feature, in this order (riskiest first):

1. The bridge: every channel, what it accepts, who may call it, and what it can do.
2. The docked-site helper and how docked sessions are kept apart.
3. Mail display and attachments.
4. The AI's tools and what can trigger them.
5. Stored secrets, logs and crash output.
6. Packaging: fuses, what goes into the app bundle, and the update path.

Each finding becomes a fix plus a test. The output is a short report in `docs/security/`.

## Later

- **Signing and notarisation** with the Apple developer identity, plus **automatic updates**, so fixes reach users within days.
- A **security.txt and disclosure policy**, telling researchers how to report problems.
- An **outside audit** by a security firm before a public 1.0.
- A **bug bounty** once Orbit has users.

## Open questions

- Should Orbit warn about known phishing and malware sites? Safe Browsing isn't built into Electron; Google offers it as a separate service with its own terms.
- How quickly must Orbit follow Electron releases? Suggested: within a week for security fixes, within one major version otherwise.
