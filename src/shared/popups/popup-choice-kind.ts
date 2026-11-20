/**
 * What the user did in a pop-up.
 */
export enum PopupChoiceKind {
  /** A menu item, a suggestion or a notice's button was chosen. */
  Chosen = 'chosen',
  /** A dialog's button was used. */
  Submitted = 'submitted',
  /** Closed without a choice: Escape, or a click elsewhere. */
  Dismissed = 'dismissed',
}
