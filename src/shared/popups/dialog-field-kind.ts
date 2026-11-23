/**
 * The kinds of field a pop-up dialog can hold.
 */
export enum DialogFieldKind {
  Text = 'text',
  /** Text that is never shown as typed, such as a site's password. */
  Password = 'password',
  Checkbox = 'checkbox',
  Select = 'select',
}
