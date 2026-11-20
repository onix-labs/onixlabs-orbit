/**
 * A User-Agent a site may be given instead of Orbit's own.
 */
export enum UserAgentPreset {
  /** Orbit's honest User-Agent: Chrome's, followed by Orbit's brand. */
  Orbit = 'orbit',
  /** Chromium's User-Agent without Orbit's brand, for sites that refuse browsers they don't know. */
  Chromium = 'chromium',
}
