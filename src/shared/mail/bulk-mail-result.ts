import type { MovedMessage } from './moved-message';

/**
 * What doing something to many messages did.
 */
export interface BulkMailResult {
  /** The messages moved (by a move, archive, delete or junk), so it can be undone. */
  readonly moved: ReadonlyArray<MovedMessage>;
  /** How many the service would not change. */
  readonly failed: number;
}
