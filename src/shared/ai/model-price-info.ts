import type { ModelPriceSource } from './model-price-source';

/**
 * What a model costs, in US dollars per million tokens, and where that comes from. Both prices are
 * `undefined` when it is not known.
 */
export interface ModelPriceInfo {
  readonly model: string;
  readonly inputPerMillion: number | undefined;
  readonly outputPerMillion: number | undefined;
  readonly source: ModelPriceSource;
  /** When a listed price was last checked, as `YYYY-MM`. */
  readonly checkedOn: string | undefined;
}
