/**
 * How many cookies were copied from one session to another, and how many the target refused.
 */
export interface CookieCopyResult {
  readonly copied: number;
  readonly failed: number;
}
