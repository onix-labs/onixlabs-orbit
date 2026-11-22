/**
 * What a link that isn't a web page is.
 */
export enum AppLinkKind {
  /** A `mailto:` link: a new message in Orbit's mail. */
  Mail = 'mail',
  /** A link another app on the computer may handle (Zoom, Slack, the phone), once the user agrees. */
  App = 'app',
  /** A local file, script, Orbit's or Chromium's own page, a network share, or not a link at all. */
  Refuse = 'refuse',
}
