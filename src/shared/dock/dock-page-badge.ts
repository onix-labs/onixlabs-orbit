/**
 * The badge a docked app's page set with `navigator.setAppBadge`.
 */
export interface DockPageBadge {
  /** The count, `0` for none, or `undefined` for a badge without a number. */
  readonly count: number | undefined;
}
