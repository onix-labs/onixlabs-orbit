/**
 * What the when dialog asks: its heading, the button's label, and the times to offer.
 */
export interface WhenDialogData {
  readonly heading: string;
  readonly confirmLabel: string;
  /** Ready-made choices, as labels and ISO 8601 times. */
  readonly choices: ReadonlyArray<{ readonly label: string; readonly at: string }>;
}
