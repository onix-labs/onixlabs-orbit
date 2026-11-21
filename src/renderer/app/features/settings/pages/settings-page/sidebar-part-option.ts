import type { OptionalPart } from '@shared/models/optional-part';

/**
 * A part the user can show or hide in the side strip, as Settings › Appearance lists it.
 */
export interface SidebarPartOption {
  readonly part: OptionalPart;
  readonly label: string;
}
