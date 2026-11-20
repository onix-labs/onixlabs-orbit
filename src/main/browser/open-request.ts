/**
 * A link a page asked to open in a new tab.
 */
export interface OpenRequest {
  readonly url: string;
  /** Opened behind the current tab, as a middle click or Command-click does. */
  readonly inBackground: boolean;
}
