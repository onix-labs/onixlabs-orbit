/**
 * How the browser's side panel is laid out, kept across restarts: its width, dragged by the user,
 * and which of its sections are folded away.
 */
export interface BrowserLayout {
  /** The side panel's width, in CSS pixels. */
  readonly sidePanelWidth: number;
  readonly showsTabs: boolean;
  readonly showsBookmarks: boolean;
}
