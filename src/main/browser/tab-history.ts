/**
 * A tab's back and forward list: the pages it went through, and which it shows. Only web pages are
 * kept, and never what the pages held (form text, scroll), so nothing of a page's own state is
 * written to disk.
 */
export interface TabHistory {
  readonly entries: ReadonlyArray<{ readonly url: string; readonly title: string }>;
  /** The entry the tab shows. */
  readonly index: number;
}
