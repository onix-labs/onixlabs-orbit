/**
 * What {@link PebbleConfirm} asks.
 */
export interface ConfirmOptions {
  readonly heading: string;
  readonly message: string;
  /** The confirming button's label; "OK" by default. Name the action: "Delete", "Sign out". */
  readonly confirmLabel?: string | undefined;
  readonly cancelLabel?: string | undefined;
  /** Draws the confirming button in danger red, for actions that can't be undone. */
  readonly destructive?: boolean | undefined;
}
