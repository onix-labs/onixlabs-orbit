# Adding to a part of Orbit

Each part (browser, mail, calendar, to-dos, notes, assistant, downloads) is built the same way, so
parts can be worked on side by side without touching each other.

## Main process: `src/main/<part>/`

1. **A module.** `<part>-module.ts` exports a class extending `FeatureModule`
   (`src/main/app/feature-module.ts`): a `name`, its `migrations`, and `start(context)`. Add one
   line to `src/main/app/feature-modules.ts`.
2. **Migrations** use the part's own range of versions (see `storage/migrations/orbit-migrations.ts`):
   browser and dock 100–199, mail 200–299, calendar 300–399, to-dos 400–499, notes 500–599,
   assistant 600–699, downloads 700–799. A released migration is never edited.
3. **Storage** goes through `context.database` (asynchronous, on its own thread). Write a store
   class per table group, tested with `InProcessDatabase`.
4. **Secrets** (tokens, passwords, API keys) go through `context.secrets`, never the database in
   the clear and never to a window.
5. **Messages**: handler classes register contracts with `context.ipc`; events go out through
   `context.events` (`publish` to every window, `publishTo` to one).
6. **Actions**: register the part's short list of actions with `context.actions` (see
   `src/main/actions/action-definition.ts`). Names are `<part>.<verb-noun>`. Pick the effect
   honestly: anything that sends, deletes, books, pays or shares always needs the user's approval.
   Parts use each other only through actions, never by importing each other.
7. **Web sessions** a part creates are registered with `context.webSessions`, so downloads and
   permissions reach them, and unregistered (`unregister`) when they are gone.
8. **Events**: post what happened (a message arrived, an invitation came in) to
   `context.orbitEvents` as an `OrbitEvent` with a `subjectKey` that names the thing itself (an
   invitation's iCalendar UID, not the email it came in), so agents can avoid asking twice.
9. **Accounts**: mail owns sign-in and provides the `AccountDirectory` through
   `context.accounts.provide(...)` at start; calendar and to-dos read it with
   `context.accounts.get()` and ask it for access tokens.
10. **The application menu** belongs to the browser. Add items with `context.menu.add(...)`
   (`AppMenuExtension`: a section, a label, a shortcut that isn't taken, and a `MenuCommand`); the
   focused window receives the command and goes where `targetOfMenuCommand` points.
11. **Electron behind abstractions.** Anything that touches Electron or the network sits behind an
   abstract class, so the logic is tested in plain Node with fakes.
12. **Part-specific settings** live in the part's own tables, not in `OrbitSettings`.
13. **Agents** (see "The AI engine and the agents" in `architecture.md`). The AI module starts last,
   so keep `AiModule` at the end of `feature-modules.ts`. For the part's agent to work well:
   - Write each action's `description` for a model: what it does, when to use it, what it answers.
     Every agent sees every action.
   - Reads from mail, the browser and the calendar, and reading a note's text, are treated as
     untrusted content (other people may have written it), so after one the agent asks before
     anything but a read (`is-untrusted-source.ts`). Mark such actions `Read`.
   - The agents wake on `mail.message-received`, `calendar.invitation-received`, `todos.todo-due`
     and `notes.note-saved`; the browser agent only when asked. Put what an agent needs to triage
     into `details` (sender, subject, a short body, meeting links) and keep it plain data.
   - To hand work to another part on the user's click, run its action from your own handler
     (`context.actions.get(name)?.invoke(input)`) and check the answer with your own schema; the
     click is the approval.
   - The browser part should offer `browser.search-web` (open a tab with search results for a
     query): agents use it to answer questions outside their job.

## Shared: `src/shared/<part>/` and `src/shared/ipc/`

- Models (interfaces), their zod schemas (`*-schema.ts`), and pure functions. No Electron, no Node.
- Channels go in `IpcChannel` under the part's prefix (`mail:list-messages`).
- One contract per channel in `src/shared/ipc/contracts/`.
- One `<Part>Api` interface in `src/shared/ipc/<part>-api.ts`, added to `RendererApi`.

## Preload: `src/preload/create-<part>-api.ts`

One function building the part's API from its contracts; one line in `create-renderer-api.ts`.

## Screens: `src/renderer/app/features/<part>/`

- `<part>.routes.ts` (already exists for every part) with `Page` components in `pages/`,
  presentational components in `components/`, stores and repositories in `services/`.
- The bridge: add the part to `OrbitBridge`, `PreloadOrbitBridge` and `isRendererApi`, and an
  in-memory `Preview<Part>` class in `core/platform/` used by `PreviewOrbitBridge`, so the part
  works in tests and in a plain browser.
- Use Pebble's building blocks from `src/pebble/components/`; add to Pebble rather than styling one-offs.
- Features never import each other; anything two parts use goes in `app/shared/`.
- An "Ask" button in the part's header: `<app-assistant-launcher [part]="assistantPart" />`
  (`app/shared/ui/assistant-launcher/`, with `assistantPart: OrbitPartName` on the component, and
  `[attach]` for what the user has open), which opens the assistant's panel beside the part on its
  agent, with the item attached to the question. A part that draws a web page (or anything) over
  the window must size it to its own tile, which shrinks when the panel opens.
