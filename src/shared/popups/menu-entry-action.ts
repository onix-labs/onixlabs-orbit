/**
 * A small second button at the end of a menu line, such as a tab's close button in the list of
 * tabs. Its id comes back as the choice when it is pressed.
 */
export interface MenuEntryAction {
  readonly id: string;
  /** Its name for screen readers, such as `Close Page A`. */
  readonly label: string;
  /** An icon name, such as `x`. */
  readonly icon: string;
}
