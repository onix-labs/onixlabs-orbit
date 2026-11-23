import type { UnsentResolution } from '../models/unsent-resolution';

/**
 * Settles a change that did not reach the account.
 */
export interface ResolveUnsentRequest {
  readonly id: number;
  readonly resolution: UnsentResolution;
}
