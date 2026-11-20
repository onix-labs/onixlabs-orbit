/**
 * What a dialog's button does, which decides how it is drawn and which key presses it.
 */
export enum DialogButtonRole {
  /** Confirms the dialog; Enter presses it, and it needs every required field filled in. */
  Primary = 'primary',
  Secondary = 'secondary',
  /** Removes something; drawn in the danger colour. */
  Destructive = 'destructive',
  /** Dismisses the dialog, as Escape does. */
  Cancel = 'cancel',
}
