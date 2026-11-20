/**
 * How {@link PebbleDialog} opens a dialog.
 */
export interface PebbleDialogOptions<TData> {
  /** What the dialog's component reads through `DIALOG_DATA`. */
  readonly data?: TData | undefined;
  /** The dialog's accessible name; use its heading. */
  readonly label?: string | undefined;
  /** Any CSS width; 32rem by default, never wider than the window. */
  readonly width?: string | undefined;
  /** Keeps Escape and backdrop clicks from closing it, for a dialog that must be answered. */
  readonly disableClose?: boolean | undefined;
}
