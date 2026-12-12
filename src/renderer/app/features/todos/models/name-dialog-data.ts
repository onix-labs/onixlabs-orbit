/**
 * What the name dialog asks for, such as a new section's name.
 */
export interface NameDialogData {
  readonly heading: string;
  readonly label: string;
  /** The name to start from; empty for a new thing. */
  readonly name: string;
  readonly confirmLabel: string;
}
