/**
 * A tab as agents see it.
 */
export interface BrowserTabSummary {
  readonly tabId: string;
  readonly title: string;
  readonly url: string;
  readonly isActive: boolean;
}
