/**
 * What a model costs, in US dollars per million tokens.
 */
export interface ModelPrice {
  readonly inputPerMillion: number;
  readonly outputPerMillion: number;
}
