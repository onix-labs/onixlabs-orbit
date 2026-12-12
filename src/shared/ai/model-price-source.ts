/**
 * Where a model's price comes from.
 */
export enum ModelPriceSource {
  /** Orbit's price list. */
  Listed = 'listed',
  /** Entered by the user. */
  User = 'user',
  /** It runs on this computer, so it costs nothing. */
  Local = 'local',
  /** Nobody knows yet: shown as "price unknown". */
  Unknown = 'unknown',
}
