import type { ModelPrice } from '../usage/model-price';

/**
 * One model in the price list. `price` is `undefined` when the service's price is not known yet:
 * the model is listed on purpose, so it shows as "price unknown" rather than being forgotten.
 */
export interface ListedModelPrice {
  readonly model: string;
  readonly price: ModelPrice | undefined;
  /** When the price was last checked against the service's own price page, as `YYYY-MM`. */
  readonly checkedOn: string | undefined;
}
