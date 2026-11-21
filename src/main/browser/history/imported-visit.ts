/**
 * A visit made in another browser, brought into the history at the time it was made.
 */
export interface ImportedVisit {
  readonly url: string;
  readonly title: string;
  /** Milliseconds since the Unix epoch. */
  readonly visitedAt: number;
}
