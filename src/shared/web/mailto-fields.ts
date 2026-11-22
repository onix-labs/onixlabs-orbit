/**
 * What a `mailto:` link fills a new message with. Blind copies are never carried: a page could hide
 * a recipient there that the user would not see before sending.
 */
export interface MailtoFields {
  /** The addresses, separated by commas. */
  readonly to: string;
  readonly cc: string;
  readonly subject: string;
  readonly body: string;
}
