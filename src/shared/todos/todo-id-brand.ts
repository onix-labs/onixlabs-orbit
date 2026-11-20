/**
 * Marks a string as a to-do's id, so it cannot be confused with any other string.
 */
export interface TodoIdBrand {
  readonly todoIdBrand: never;
}
