/**
 * Which button closed a dialog, and what its fields held then.
 */
export interface DialogResult {
  readonly buttonId: string;
  readonly values: Readonly<Record<string, string>>;
}
