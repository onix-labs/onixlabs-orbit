/**
 * The tab an action opened.
 */
export interface OpenedTab {
  readonly tabId: string | undefined;
  readonly url: string;
}
