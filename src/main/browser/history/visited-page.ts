/**
 * A page in the history with how often it was visited, for the address bar's suggestions.
 */
export interface VisitedPage {
  readonly url: string;
  readonly title: string;
  readonly visits: number;
  readonly lastVisitedAt: number;
}
