/**
 * A `[[link` being typed: where it starts (at the first `[`) and what has been typed after it.
 */
export interface LinkQuery {
  readonly start: number;
  readonly query: string;
}
