/**
 * A note's text after its `[[links]]` were pointed at a new title.
 */
export interface RewrittenLinks {
  readonly body: string;
  /** How many links changed. */
  readonly count: number;
}
