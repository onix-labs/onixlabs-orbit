# To-dos and Alexa lists

_Checked 20 November 2026, for Epic 10._

## What we found

Amazon closed outside access to Alexa's lists in 2024, and we found nothing since that reopens it.

- Amazon's developer documentation (the "Deprecated features" page of the Alexa Skills Kit) says that
  **from 1 July 2024, list skills and the List Management REST API can no longer be used to reach
  Alexa lists**, including the Alexa Shopping and To-Do lists.
- Todoist, AnyList and others lost their Alexa list sync on that date. Bring! still works, but only
  if you name it in the command ("Alexa, open Bring and add milk"). That is a skill of its own, not
  access to Alexa's lists.
- Home Assistant users reported their Alexa list integrations broke at the same time.
- The only other ways in are unofficial: scraping the Alexa website or app with the user's Amazon
  sign-in. That breaks Amazon's terms, breaks whenever Amazon changes its pages, and would mean Orbit
  holding the user's Amazon password. **Orbit doesn't do this.**

Sources:

- [Alexa Skills Kit: Deprecated features](https://developer.amazon.com/ar-SA/docs/alexa/ask-overviews/deprecated-features.html)
- [Home Assistant community: Alexa list API to be deprecated 1 July 2024](https://community.home-assistant.io/t/alexa-list-api-to-be-deprecated-july-1st-2024/735626)
- [Digitec: Amazon makes life difficult for suppliers like Bring](https://www.digitec.ch/en/page/alexa-amazon-makes-life-difficult-for-suppliers-like-bring-33803)
- [NewsBytes: Alexa to stop supporting third-party shopping list apps](https://www.newsbytesapp.com/news/science/alexa-to-stop-supporting-popular-third-party-shopping-list-apps/story)

We didn't check whether Amazon has opened a new list API since 2024. Look again if Amazon announces
one.

## What Orbit does instead

- **There is no Alexa integration.** Orbit keeps its own lists. To reach your phone, a list can be
  linked to Apple Reminders (through iCloud) or Microsoft To Do (until Microsoft closes it in 2027).
- **To move off Alexa lists by hand:** open the list in the Alexa app, copy the items (or type them
  out), save them as a plain text file with one item per line, and use
  **Import and export › From Markdown or plain text…**. Orbit reads plain lines, `-` and `*` bullets,
  numbered items and `- [ ]` checklists, and uses the file name as the list's name.
