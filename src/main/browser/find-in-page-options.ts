/**
 * Turns Orbit's find request into Electron's options. Electron's `findNext` is easy to read
 * backwards: `true` begins a new find session and `false` moves on within the current one, so
 * Orbit's "move to the next match" is Electron's `findNext: false`. (Electron 45's Chromium moves on
 * from the active match of repeated text either way, as the end-to-end test showed with the flag
 * passed straight through; this follows Electron's documented meaning so a later Chromium can't
 * turn Enter into "start again".)
 * @param forward Whether to move downwards through the page.
 * @param isFollowUp Whether this moves on from the current match of the same text, rather than
 * starting a new search.
 * @returns Returns the options for `findInPage`.
 */
export function findInPageOptions(forward: boolean, isFollowUp: boolean): Electron.FindInPageOptions {
  return { forward, findNext: !isFollowUp };
}
