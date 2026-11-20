/**
 * A tab as a session keeps it.
 */
export interface SavedTab {
  readonly url: string;
  readonly title: string;
  readonly isPinned: boolean;
}
