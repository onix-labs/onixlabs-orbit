/**
 * A question put to the user in a system dialog before Orbit does something risky with a download.
 */
export interface DownloadPrompt {
  /** The question, in a sentence. */
  readonly message: string;
  /** Why it matters. */
  readonly detail: string;
  /** The label of the button that goes ahead. */
  readonly confirmLabel: string;
}
