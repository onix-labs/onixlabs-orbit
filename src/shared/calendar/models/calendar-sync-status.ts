/**
 * Whether the calendar can reach the user's accounts, and how the last sync went.
 */
export interface CalendarSyncStatus {
  /** False when no account directory is available (mail has not provided sign-in). */
  readonly accountsAvailable: boolean;
  readonly connectedAccounts: number;
  readonly isSyncing: boolean;
  readonly lastSyncedAt?: string | undefined;
  readonly message?: string | undefined;
}
