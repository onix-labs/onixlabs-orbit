/**
 * A bookmark the user opened, and where.
 */
export interface BookmarkOpen {
  readonly url: string;
  /** Command-click or middle click: in a new tab. */
  readonly inNewTab: boolean;
}
