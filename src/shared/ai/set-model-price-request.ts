/**
 * The user's own price for a model, in US dollars per million tokens; both `undefined` forgets it,
 * so the listed price (or "price unknown") applies again.
 */
export interface SetModelPriceRequest {
  readonly model: string;
  readonly inputPerMillion: number | undefined;
  readonly outputPerMillion: number | undefined;
}
