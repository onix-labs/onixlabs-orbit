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

## House style

The Angular, Electron and TypeScript house styles apply everywhere: one export per file, explicit
types, no `any`, no `as`, signals and `OnPush`, separate template and style files, constructor
injection, Pebble tokens rather than hard-coded colours. ESLint enforces most of it.
