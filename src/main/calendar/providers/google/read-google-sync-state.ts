import type { GoogleSyncState } from './google-sync-state';

/**
 * Reads what {@link writeGoogleSyncState} wrote (`g1:<fullSyncAt>:<token>`).
 * @param text The stored text.
 * @returns Returns the state, or `undefined` for none or anything else.
 */
export function readGoogleSyncState(text: string | undefined): GoogleSyncState | undefined {
  const match: RegExpExecArray | null = /^g1:(\d{1,16}):(.+)$/s.exec(text ?? '');
  return match === null ? undefined : { fullSyncAt: Number(match[1]), token: match[2] ?? '' };
}
