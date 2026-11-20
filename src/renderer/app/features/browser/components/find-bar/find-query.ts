/**
 * What to find in the page, and which way.
 */
export interface FindQuery {
  readonly text: string;
  readonly forward: boolean;
  /** Moves to the next match of the same text, rather than starting again. */
  readonly findNext: boolean;
}
