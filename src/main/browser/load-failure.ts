/**
 * Why a page's own document failed to load.
 */
export interface LoadFailure {
  readonly code: number;
  readonly description: string;
  readonly url: string;
}
