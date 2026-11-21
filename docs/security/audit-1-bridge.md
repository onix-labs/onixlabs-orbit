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

## Low findings

| Finding | Outcome |
| --- | --- |
| The mail link rewriter only handled `<a href>`, so `<area>` and SVG `xlink:href` links stayed live. | Fixed: all three are rewritten, and frames in Orbit's windows may only stay on their own document or Orbit's pages (`cb4fd60`). |
| Once the user shows a message's pictures, CSS `background: url()` pictures load too, and the tracking-pixel filter doesn't see them. | Accepted: until the user chooses Show pictures, the mail frame's own policy blocks every kind of picture, CSS included. After that, CSS pictures are pictures the user asked for, as in other mail apps. |
| Imported or assistant-written note HTML could use any `class` or `id`, and so fake Orbit's buttons in the preview. | Fixed: notes keep only the classes their rendering adds, and drop ids (`5f14397`). |
| "Copy browser sign-in" copies every browser cookie into a docked app; app icons were fetched with the app's cookies. | Icons fixed: fetched without cookies (`ba17a1c`). Copying all cookies accepted on 21 November 2026: sign-ins often live on other sites, and an attacker able to misuse it could already use the browser's own sign-ins. |
| Testing a connection showed up to 300 characters of any server's reply, and named services accepted any address. | Fixed: only a provider's own error message is shown, and Anthropic, OpenAI, Gemini, xAI and DeepSeek keep to their official servers; other servers go through Custom or Ollama (`c6bbaf6`). |
| The to-do and assistant export dialogs floated free. | Fixed: they open as sheets on the window that asked (`d1a350e`). |
| Note import was thought to follow symbolic links out of the chosen folder. | Not a problem: the folder walk sees a link as neither file nor folder, and only pictures the walk found are read. A test now holds this in place (`15bf555`). |

## Noted, no change planned

- **Sign-in client ids** can be changed from the screens. Tokens still only go to Microsoft and Google and back to Orbit, so nothing leaks; the user would see a different app name when signing in.
- **Assistant approvals** can be set from the screens. That's what the settings are for; the screens could act directly anyway.
- **Ollama models** may name any registry. The cost is disk space only.
- **Development builds** trust the dev server on `localhost:4400`. Packaged builds trust only `app://orbit`.
- **Trusted Types** would add a second lock behind DOMPurify. Worth adding when the content policy is next touched.

## Next

Audit 2 covers the docked-site helper and how docked sessions are kept apart; the attacker tests in the plan start with the bridge findings above.
