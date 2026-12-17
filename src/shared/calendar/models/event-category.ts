/**
 * A category an account keeps for its events (Outlook's category list), with the colour Orbit
 * draws it in.
 */
export interface EventCategory {
  readonly name: string;
  /** `#rrggbb`; `undefined` for a category without a colour. */
  readonly color?: string | undefined;
}
