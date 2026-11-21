/**
 * The pop-up windows each Orbit window keeps.
 */
export enum PopupMode {
  /** Takes the keyboard: menus and dialogs. */
  Interactive = 'interactive',
  /** Never takes the keyboard: address suggestions and notices. */
  Passive = 'passive',
  /** Never takes the keyboard or the pointer: the address of the link under the pointer. */
  Status = 'status',
}
