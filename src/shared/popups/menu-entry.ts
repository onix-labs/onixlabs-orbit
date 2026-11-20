import type { MenuEntryKind } from './menu-entry-kind';

/**
 * One line of a pop-up menu. The id comes back when the item is chosen.
 */
export interface MenuEntry {
  readonly kind: MenuEntryKind;
  readonly id: string;
  readonly label: string;
  /** A Tabler icon name, such as `refresh`. */
  readonly icon?: string | undefined;
  /** The shortcut to show, already in the platform's notation. */
  readonly shortcut?: string | undefined;
  readonly disabled?: boolean | undefined;
  /** Shows a tick, for options that are on. */
  readonly checked?: boolean | undefined;
  /** Drawn in the danger colour: the item removes something. */
  readonly destructive?: boolean | undefined;
}
