/**
 * What a sync records on a link when it ends. A missing field is left alone; `null` clears it.
 */
export interface LinkState {
  readonly syncToken?: string | null | undefined;
  readonly lastSyncedAt?: string | undefined;
  readonly lastError?: string | null | undefined;
}
