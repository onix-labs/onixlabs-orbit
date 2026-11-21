/**
 * Which browser a site is told it is talking to, for the few sites that refuse browsers they don't
 * know. Orbit's own honest identity is what every other site gets.
 */
export enum UserAgentPreset {
  /** Orbit's honest User-Agent: Chrome's, followed by Orbit's brand. */
  Orbit = 'orbit',
  /** Chromium's User-Agent without Orbit's brand, for sites that refuse browsers they don't know. */
  Chromium = 'chromium',
  /** Google Chrome's, with Chrome's brand in the client hints. */
  Chrome = 'chrome',
  /** Apple Safari's on a Mac, with no client hints, as Safari sends none. */
  Safari = 'safari',
}
