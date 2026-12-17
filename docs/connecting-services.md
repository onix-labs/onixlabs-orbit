# Connecting Orbit to your accounts and AI services

_Checked against each service's documentation in November 2026._

This guide covers everything you do, once, to connect Orbit to Microsoft, Google, iCloud and the AI
services. For each one it also says what Orbit asks for and why.

Orbit runs on your computer and talks to each service directly. Sign-ins, passwords and keys stay
in your macOS keychain (through Electron's `safeStorage`), and Orbit has no server of its own.

| Service | What it gives Orbit | What you set up |
|---|---|---|
| Microsoft (Outlook.com, Microsoft 365) | Mail, calendars, Microsoft To Do | Nothing: sign in with your Microsoft account |
| Google (Gmail, Google Calendar) | Mail, calendars | An OAuth client in Google Cloud (free, about ten minutes) |
| iCloud | Calendars | An app-specific password (about two minutes) |
| Any other CalDAV calendar (Fastmail, Nextcloud, Synology, Zoho, work servers) | Calendars | Your address and password (or an app password) |
| Claude, ChatGPT, Gemini, Grok, DeepSeek | The assistant and agents | An API key from the service |
| Ollama | The assistant and agents, on this computer | Nothing, or one click to install it |

---

## Microsoft: Outlook.com and Microsoft 365

Orbit signs in the way Microsoft recommends for desktop apps: the authorization code flow with PKCE
for a public client. The sign-in page opens in your usual browser and then hands back to Orbit at
`http://localhost`. Orbit carries ONIXLabs' own Microsoft registration, so you only sign in with
your email, password and two-step verification, on Microsoft's page.

### Use your own registration (optional)

You need this only to sign in through a registration of your own, for example one your organisation
controls. A client id entered in Orbit takes the place of the built-in one.

1. Go to the [Microsoft Entra admin centre](https://entra.microsoft.com) › **Identity** ›
   **Applications** › **App registrations**, or to **App registrations** in the
   [Azure portal](https://portal.azure.com), and sign in. Any Microsoft account works, including
   an Outlook.com one. If it has no directory yet, Microsoft creates one for it.
2. Choose **New registration**.
3. **Name:** `Orbit`.
4. **Supported account types:** choose **Accounts in any organizational directory (Any Microsoft
   Entra ID tenant - Multitenant) and personal Microsoft accounts (e.g. Skype, Xbox)**. Orbit signs
   in through the `common` endpoint, which serves both kinds of account. With "Personal Microsoft
   accounts only", Microsoft refuses `common` (error AADSTS9002331), and Orbit says so.
5. **Redirect URI:** choose the platform **Public client/native (mobile & desktop)** and enter
   `http://localhost`, with no port and no path. Microsoft ignores the port of a localhost redirect
   ([redirect URI rules](https://learn.microsoft.com/en-us/entra/identity-platform/reply-url#localhost-exceptions)),
   so Orbit can pick a free port each time. Don't register it under **Web**. A Web redirect makes
   Microsoft demand a client secret, which a desktop app can't keep (AADSTS7000218).
6. Choose **Register**.
7. On the overview page, copy the **Application (client) ID**.
8. In Orbit, open **Settings › Accounts › Sign-in setup**, paste it into **Microsoft application
   (client) ID** and save. You don't need a client secret or any certificate.
9. Optional: if signing in later says a client secret is required, open the registration's
   **Authentication** page and set **Allow public client flows** to **Yes**.

You don't need to add API permissions on the **API permissions** page. Orbit asks for its scopes when
you sign in, and Microsoft shows them on its consent page. For a work or school account, your
organisation's administrator may have to approve Orbit first. If so, Microsoft says so on the sign-in
page.

### Connect an account

Go to **Settings › Accounts**, choose **Add Outlook.com or Microsoft 365**, sign in in your browser, accept
the consent page, and return to Orbit. The same sign-in covers mail, calendars and To Do.

### What Orbit asks Microsoft for

| Scope | Why |
|---|---|
| `openid`, `profile`, `email` | To learn which account signed in (its address and name) from the ID token |
| `offline_access` | To get a refresh token, so you stay signed in. Microsoft rotates it on each refresh, and Orbit keeps the newest one |
| `User.Read` | To read your basic profile |
| `Mail.ReadWrite` | To read, file, flag, mark and delete your mail, and to save drafts |
| `Mail.Send` | To send mail and replies, only when you (or an agent you approved) choose Send |
| `Calendars.ReadWrite` | To show your calendars, add and change events, and answer invitations |
| `Tasks.ReadWrite` | To keep Microsoft To Do lists in step with Orbit's to-dos |
| `MailboxSettings.ReadWrite` | To read your Outlook category list, so events show in their category's colour and the event window offers your categories; and to read and set out-of-office replies. Read and change are one permission, so one consent covers both |

An account connected before Orbit asked for `MailboxSettings.ReadWrite` keeps working as it was:
mail, calendars and To Do are unaffected, and events show in their calendar's colour. **Settings ›
Accounts** shows a quiet **Reconnect** beside it; reconnecting opens Microsoft's consent page with
the new permission, and the category colours arrive at the next sync. If your organisation refuses
the permission, Orbit leaves the colours out and asks again a day later.

If Microsoft later needs you to sign in again (a changed password, multi-factor authentication or
a new consent), Orbit shows **Sign in again** for the account rather than failing in the background.

---

## Google: Gmail and Google Calendar

Google signs in a desktop app with an OAuth client of type **Desktop app**. The browser hands back
to `http://127.0.0.1` on a free port, with PKCE. Google gives desktop clients a "secret" that isn't
really secret, and Orbit keeps it in your keychain anyway.

### Create the OAuth client

1. Go to the [Google Cloud console](https://console.cloud.google.com) and create a project (for
   example, `Orbit`).
2. Under **APIs & Services › Library**, enable the **Gmail API** and the **Google Calendar API**.
3. Set up the consent screen (**Google Auth Platform**, or **APIs & Services › OAuth consent
   screen**):
   - **App name:** `Orbit`, with your own address as the support and developer contact.
   - **Audience / User type:** **External**.
   - **Test users:** add the Google address or addresses you'll connect.
   - **Data access / Scopes:** optionally add `https://mail.google.com/`,
     `https://www.googleapis.com/auth/calendar.calendarlist.readonly`,
     `https://www.googleapis.com/auth/calendar.events`, `openid`, `email` and `profile`. Orbit asks
     for them at sign-in either way.
4. Under **Clients** (or **Credentials › Create credentials › OAuth client ID**), choose the
   application type **Desktop app**, name it `Orbit` and create it.
5. Copy the **Client ID** (it ends in `.apps.googleusercontent.com`) and the **Client secret**.
6. In Orbit, open **Settings › Accounts › Sign-in setup** and paste both into **Google client ID**
   and **Google client secret**.

**Keep it signed in for longer than a week.** While the consent screen's publishing status is
**Testing**, Google lets refresh tokens last only 7 days. After that, Orbit asks you to sign in
again. For your own use, choose **Publish app** to move it to **In production**. Google then shows
an "unverified app" warning on the consent page (choose **Advanced › Go to Orbit**), and the
refresh token stops expiring weekly. Google's review is needed only to offer the app to other
people.

### Connect an account

Go to **Settings › Accounts**, choose **Add Gmail**, sign in in your browser, allow
access, and return to Orbit. The same sign-in covers mail and calendars: the Google account's
calendars appear in Orbit's calendar a few seconds later. Orbit asks for consent every time (`prompt=consent` with
`access_type=offline`), because that is the only way Google reliably issues a refresh token.

### What Orbit asks Google for

| Scope | Why |
|---|---|
| `openid`, `email`, `profile` | To learn which account signed in |
| `https://mail.google.com/` | Gmail's full-access scope. Orbit reads, labels, archives, trashes, deletes and sends mail and saves drafts. Permanent deletion needs this scope rather than `gmail.modify` |
| `https://www.googleapis.com/auth/calendar.calendarlist.readonly` | To list your calendars (their names, colours and whether you can change them). `calendarList.list` accepts this narrower scope; Orbit never changes the list or a calendar's own settings |
| `https://www.googleapis.com/auth/calendar.events` | To show your events, add and change them, delete them, and answer invitations (by setting your own guest response) |
| `https://www.googleapis.com/auth/gmail.settings.basic` | To turn your vacation responder (out-of-office reply) on and off and change it, and to add, change and delete Gmail filters, including the filter that blocks a sender. Gmail's full-access scope above already lets Orbit *read* these; only changing them needs this one. Orbit never touches forwarding, POP/IMAP, delegation or send-as settings, which need a different scope |

Earlier versions of Orbit asked for the broader `https://www.googleapis.com/auth/calendar`. An
account connected then keeps working, and signs in with the narrower scopes the next time it
signs in.

**How Orbit syncs Google calendars.** Once a day it fetches every calendar's events from two
months back to a year ahead, with repeating events expanded by Google (`singleEvents=true`).
Between those, about every ten minutes, it asks only for what changed since Google's sync token;
if Google no longer accepts the token (`410 Gone`), it fetches the window again. Changes are sent
with the event's ETag (`If-Match`), so a copy changed elsewhere in the meantime is never
overwritten; Orbit keeps Google's copy instead. Guests are told about changes
(`sendUpdates=all`). Throttling (429, 503, or Google's 403 `rateLimitExceeded`) is waited out.
Meet and other conference links show as the event's Join link; Orbit doesn't create new Meet
conferences, so a link you add goes into the event's description.

An account connected before Orbit asked for `gmail.settings.basic` keeps working as it was: mail
and calendars are unaffected, and Orbit can still show its out-of-office reply and filters. To
change them, **Settings › Accounts** shows a quiet **Reconnect** beside it; reconnecting opens
Google's consent page with the new permission. If you untick it there, Orbit keeps working and
says so when you try to change a reply or a filter.

Google classes `https://mail.google.com/` and `https://www.googleapis.com/auth/gmail.settings.basic`
as restricted scopes. That is why the app stays unverified (above) unless you publish it to other
people, which would need Google's verification and security assessment covering both. If you
created your own OAuth client before this permission was added, add
`https://www.googleapis.com/auth/gmail.settings.basic` under **Data access / Scopes** too (optional,
as Orbit asks for it at sign-in either way).

---

## Out-of-office replies, rules and blocking senders

Orbit keeps none of these itself: it reads and changes what Outlook and Gmail keep, so they work
whether or not Orbit is open, and show the same in Outlook and Gmail's own apps.

- **Out of office.** In **Settings › Accounts**, choose **Out of office** beside an account. Turn
  the reply on, off, or on between two times, and write the message (Gmail adds a subject; Outlook
  can send a different message to people outside your organisation). Choose who gets it: everyone,
  only your contacts, or only people in your organisation (Gmail's "only my domain" needs a Google
  Workspace account). While a reply is answering mail, Mail shows **Out of office is on** above the
  messages, with **Turn off**.
- **Rules.** Choose **Rules** beside an account to see its Outlook rules or Gmail filters, turn
  Outlook rules on or off, and add, change or delete them. Orbit edits a common set: who it's
  from, who it's to, words in the subject, and attachments; then move (Gmail: label and skip the
  inbox), label (Gmail), mark read, star (Gmail), delete, forward, and stop later rules (Outlook).
  A rule that uses anything else (words in the body, importance, categories, Gmail search words,
  exceptions) is shown read-only with what else it uses; change it in Outlook or Gmail. Gmail can't
  change a filter in place, so Orbit adds the new one, then deletes the old. Gmail forwards only to
  an address you have already confirmed under **Forwarding** in Gmail's settings.
- **Block a sender.** In a message from an Outlook or Gmail account, choose **Block sender**. Orbit
  adds a rule to that account that deletes the sender's mail as it arrives (an Outlook rule named
  "Block …", or a Gmail filter that bins it). It shows in the account's rules, where you can remove
  it.

Mail servers (IMAP) and iCloud keep no rules Orbit can reach yet, so these choices don't show for
them.

---

## iCloud: calendars

iCloud doesn't offer OAuth to other apps. CalDAV clients use your Apple Account email and an
**app-specific password**, sent only over HTTPS to `caldav.icloud.com` and the `pNN-caldav.icloud.com`
server iCloud keeps your calendars on.

Your Apple Account password itself won't work, and Orbit refuses it before it leaves the window:
Apple only lets other apps in with a password made for them, which you can revoke on its own.

1. Two-factor authentication must be on for your Apple Account (it is for almost every account).
2. Go to [appleid.apple.com](https://appleid.apple.com) (it now opens
   [account.apple.com](https://account.apple.com)) and sign in.
3. Open **Sign-In and Security › App-Specific Passwords**, choose **Generate an app-specific
   password** (the **+** button), and name it `Orbit`.
4. Copy the password (it looks like `abcd-efgh-ijkl-mnop`). Apple shows it only once.
5. In Orbit, go to **Settings › Accounts**, choose **Add iCloud**, and enter your Apple Account
   email and that password. The dialog's link opens Apple's page in your usual browser.

Before keeping anything, Orbit checks the two with iCloud the standard way (RFC 6764 and RFC
4791): it reads the current-user principal and its calendar home. If iCloud refuses them, Orbit
says so and saves nothing. Accepted, the password goes only into your keychain, and the calendar
lists the calendars that hold events (reminders lists are left out; Orbit doesn't sync iCloud
Reminders yet). They appear within a few seconds, without restarting Orbit.

If you revoke the password at Apple, or change your Apple Account password (which revokes every
app-specific one), iCloud refuses it at the next sync. Orbit then stops sending it, so Apple
doesn't lock the account, and shows **Sign in** beside the account in **Settings › Accounts**.
Choose it and enter a new app-specific password. Removing the account deletes the password from
your keychain and the account's calendars from Orbit; they stay in iCloud.

---

## Other calendars: Fastmail, Nextcloud, Synology, Zoho and work servers

Any calendar service that offers CalDAV connects the same way as iCloud, with its own address and
password. In Orbit, go to **Settings › Accounts**, choose **Add another calendar account**, and
enter your email address and password. Some providers (Fastmail, Yahoo, Zoho) want an **app
password** made in their security settings rather than your own.

Leave **Server address** empty and Orbit works it out from your email address where the standard
allows (RFC 6764): the providers it knows (Fastmail, Yahoo), then your domain's `_caldavs._tcp`
DNS record, then your domain's `/.well-known/caldav` address. Otherwise type the address your
provider's help gives, such as `https://cloud.example.com/remote.php/dav` for Nextcloud.

- **Encryption.** An `https:` address is expected. An `http:` one is refused, under a warning,
  unless you say you understand that your password and events would cross the network unprotected
  (meant for a server on your own network that offers nothing better). A certificate that isn't
  for the server, or can't be trusted, stops Orbit before anything is sent.
- **Other hosts.** The password goes only to the address you gave. If that server sends Orbit on
  to another host (or DNS names one outside your email's domain), Orbit sends nothing there and
  asks first; choose **Continue** only if that host belongs to your calendar service. A public
  server that points at an address on your own computer or network is refused outright.
- **Servers that leave things out.** Orbit makes do without sync tokens (it reads the calendar
  whole), without a named principal or calendar home (it looks for calendars at the address you
  gave), and without ETags on saving (it asks for them).

As with iCloud, the password is checked before anything is kept, goes only into your keychain, and
stops being sent if the server later refuses it, until you choose **Sign in** beside the account.

---

## AI services

Orbit's assistant and agents use whichever service you connect. In the assistant, open **AI
connections**, choose **Add a connection**, pick the service, paste the key, and then choose
**Test and discover models**. That
replaces the starting list of models with the ones your key can use.

Each request includes the conversation, the agent's instructions and descriptions of Orbit's
actions (send mail, add an event, and so on). The service sees those, and nothing else in Orbit.
Actions that change things still wait for your approval, as the assistant's **Rules** page sets.

| Service | Where to get a key | Address Orbit uses | Starting models |
|---|---|---|---|
| Claude (Anthropic) | [console.anthropic.com](https://console.anthropic.com) › **API keys** | `https://api.anthropic.com` (Messages API) | `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5` |
| ChatGPT (OpenAI) | [platform.openai.com](https://platform.openai.com/api-keys) › **API keys** | `https://api.openai.com/v1` (Responses API) | `gpt-6.2-sol`, `gpt-6.3-astra`, `gpt-6.1-terra`, `gpt-6-luna` |
| Gemini (Google) | [Google AI Studio](https://aistudio.google.com/apikey) › **Get API key** | `https://generativelanguage.googleapis.com/v1beta/openai` (OpenAI-compatible) | `gemini-4-hydrogen`, `gemini-4-neon`, `gemini-3.8-flash`, `gemini-3.5-flash-lite` |
| Grok (xAI) | [console.x.ai](https://console.x.ai) › **API Keys** | `https://api.x.ai/v1` (OpenAI-compatible) | `grok-4.7`, `grok-4.3` |
| DeepSeek | [platform.deepseek.com](https://platform.deepseek.com/api_keys) › **API keys** | `https://api.deepseek.com` (OpenAI-compatible) | `deepseek-flash`, `deepseek-v4-pro` |
| Other | The service's own console | Any HTTPS address that speaks OpenAI's Chat Completions with tools | Discovered |

Notes:

- **Anthropic:** Orbit sends `anthropic-version: 2026-10-21`, streams, caches the prompt, and turns
  on Anthropic's refusal fallback for the models that support it. Claude Haiku has no fallback.
- **OpenAI:** current models call tools only through the Responses API, so Orbit uses it with
  `store: false`. Nothing is kept on OpenAI's side, and the model's reasoning comes back encrypted
  for the next turn. Billing has to be set up on the account before keys work.
- **Gemini:** Orbit sends tool schemas in the subset Gemini accepts, and returns Gemini 3's thought
  signatures with each tool call, as the endpoint requires.
- Every service may throttle a busy key. Orbit waits for the time the service asks (`Retry-After`),
  up to 30 seconds and twice, before showing an error.

---

## Ollama: models on this computer

Ollama runs open models locally, so nothing leaves your computer and you don't need a key.

1. In the assistant's **AI connections**, find **Ollama on this computer**. If Ollama isn't
   running, choose **Install and start Ollama** to download Orbit's pinned copy, or install it
   yourself from [ollama.com](https://ollama.com/download) and open it.
2. Download a model from the Ollama panel (for example, `llama3.2:3b`), which uses `POST /api/pull`.
   Pick one that supports tools, or agents can't use Orbit's actions.
3. Add the **Ollama (this computer)** connection. Orbit talks to `http://127.0.0.1:11434`: chat goes
   through its OpenAI-compatible `/v1/chat/completions` (tools and streamed usage are supported),
   models are listed from `/api/tags` and deleted with `DELETE /api/delete`.

---

## When something goes wrong

| What Orbit says | What to do |
|---|---|
| "The app registration accepts personal Microsoft accounts only…" | In the registration's **Authentication** page or manifest, set the supported account types to include organisational and personal accounts |
| "…has no matching redirect address" (AADSTS50011) | Add `http://localhost` under **Mobile and desktop applications** |
| "…refused Orbit's app registration (invalid_client)" | The redirect is registered as **Web**. Move it to **Mobile and desktop applications**, or set **Allow public client flows** to **Yes** |
| "Microsoft does not know that client id" | Copy the **Application (client) ID** again, not the Object ID or Directory ID |
| "iCloud refused that email and app-specific password" | Check the email is your Apple Account's, and make a new app-specific password. Your Apple Account password itself won't work |
| "The Google Calendar API is off for your Google Cloud project" | In the Google Cloud console, **APIs & Services › Library**, enable the **Google Calendar API**. The next sync picks your calendars up |
| A Google account asks to sign in again every week | Publish the consent screen to **In production** (see above) |
| "Could not reach …" / "… took too long to answer" | Check the internet connection. Orbit tries again on its next sync |
| "The service answered 401 …" for an AI connection | Create a new key and paste it into the connection |
