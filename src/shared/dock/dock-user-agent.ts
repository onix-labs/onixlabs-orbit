/**
 * Which browser a docked app's site is told it is talking to. Some sites refuse browsers they do not
 * know, so each app can borrow another browser's identity; Orbit's own honest identity is the default.
 */
export enum DockUserAgent {
  /** Orbit's own User-Agent, as the browser sends it. */
  Orbit = 'orbit',
  /** Google Chrome on this computer. */
  Chrome = 'chrome',
  /** Apple Safari on a Mac. */
  Safari = 'safari',
}
