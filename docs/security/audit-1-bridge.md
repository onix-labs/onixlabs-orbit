# Audit 1: the bridge

21 November 2026. The first area of the [security plan](plan.md): the bridge between Orbit's screens and its background process, and everything reachable through it.

## The question

Web pages, docked sites and emails never reach the bridge directly. The review checked that, and then asked a harder question: if a bug ever let an attacker run code inside Orbit's own screens, what could they do through the bridge? Every finding below is about limiting that damage, or about a way content could get in.

## What holds up

- **Who may call the bridge.** Every request is refused unless it comes from the top frame of an Orbit page on `app://orbit` (and the dev server, in development only), and every request and answer is checked against its schema (`ipc-registry.ts`, `trusted-sender-policy.ts`).
- **Web pages.** Browser tabs have no Orbit script at all. Docked sites and the passkey guard run a small script in an isolated world that exposes nothing to the page; what it reports is checked again by the background process.
- **Orbit's own pages.** Served from `app://orbit`; requests that try to climb out of the app's folder are refused (`resolve-app-asset.ts`).
- **Content in Orbit's screens.** No way was found for an email, note, calendar entry, assistant reply, page title or file name to run script in Orbit's screens. Mail renders in a frame that can't run scripts, with its own strict content policy; notes go through DOMPurify; everything else is plain text. The screens' content policy allows only Orbit's own scripts, no plugins, frames or forms.
- **Links out.** Only plain `https://` addresses with no login details in them open in the default browser.
- **Files.** Nothing reachable through the bridge lets the screens choose an arbitrary file to read or write. Imports and exports go through system dialogs; download and attachment names are cleaned; Notion archives are unpacked safely.
- **Secrets.** No channel hands a stored key, password or token back to the screens; logs redact secrets.
- **Ollama.** The download address, version and checksum are fixed in the code and checked before anything is unpacked.

## Fixed

| Severity | Finding | Fix |
| --- | --- | --- |
| High | Editing an AI connection's address without retyping the key kept the key, so it could be sent to any server. | The key is dropped when a connection moves to another server; the form asks for it again (`9a4807d`). |
| Medium | A dangerous download could be kept and opened without a person deciding. | Keeping or opening an app, installer, script or disk image needs a yes in a system dialog shown by the background process (`61fadb2`). |
| Medium | "Open files when done" could open anything not on the dangerous list, and the list missed macOS link and plug-in types. | Only documents, pictures and media open by themselves; `.webloc`, `.fileloc`, `.mobileconfig` and other macOS types join the dangerous list (`61fadb2`). |
| Medium | Saved attachments lacked macOS's "downloaded from the internet" mark, so Gatekeeper never checked them; names could hide their real type with direction characters. | Saved attachments are marked; direction and zero-width characters are stripped from names (`d5135f1`). |
| Medium | Notes loaded pictures from any web address, and the assistant can write notes without asking, so planted text could have it leak what it read through a picture's address. | Pictures from the internet wait behind a "Show pictures" notice, as in mail (`4dd9867`). |

## Still to fix (Low)

1. **Mail links in `<area>` and SVG.** The mail link rewriter only handles `<a href>`. Rewrite `area` too and remove `xlink:href`; also refuse frame navigations in Orbit's windows (`will-frame-navigate`).
2. **Mail CSS pictures.** Once the user shows pictures, CSS `background: url()` can still load a tracking image. Drop `url(` from untrusted styles.
3. **Note HTML can borrow Orbit's styles.** Imported or assistant-written HTML may use `class` and `id`, so it could fake Orbit's buttons inside the preview. Keep only the classes Orbit adds itself.
4. **Dock sign-in copying.** Docking an app with "copy browser sign-in" copies every browser cookie, for every site, into the app's session. Copy only the app's own site and known sign-in services, and fetch app icons without cookies.
5. **AI test errors.** Testing a connection returns up to 300 characters of whatever the server said, and any HTTPS host is accepted, so the screens could use it to probe servers on the local network. Return a fixed message and refuse private addresses for online services.
6. **Dialogs not attached to a window.** The to-do and AI export dialogs float free; attach every dialog to the window that asked.
7. **Note import and symbolic links.** Importing a folder follows symbolic links that point outside it. Check the real path before reading.

## Noted, no change planned

- **Sign-in client ids** can be changed from the screens. Tokens still only go to Microsoft and Google and back to Orbit, so nothing leaks; the user would see a different app name when signing in.
- **Assistant approvals** can be set from the screens. That's what the settings are for; the screens could act directly anyway.
- **Ollama models** may name any registry. The cost is disk space only.
- **Development builds** trust the dev server on `localhost:4400`. Packaged builds trust only `app://orbit`.
- **Trusted Types** would add a second lock behind DOMPurify. Worth adding when the content policy is next touched.

## Next

Audit 2 covers the docked-site helper and how docked sessions are kept apart; the attacker tests in the plan start with the bridge findings above.
