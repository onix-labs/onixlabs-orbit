/**
 * A message's HTML after sanitising: safe to put in the reading pane's sandboxed frame.
 */
export interface SanitizedMail {
  /** The body's HTML: no scripts, forms, frames, event handlers or followable links. */
  readonly body: string;
  /** The sender's style sheets, gathered from the message. */
  readonly styles: string;
  /** How many remote pictures (including tracking pixels) were held back. */
  readonly blockedImages: number;
  /**
   * Whether the sender set its own colours or backgrounds (a newsletter, a designed message), so it
   * is shown as designed rather than in dark colours.
   */
  readonly isDesigned: boolean;
}
