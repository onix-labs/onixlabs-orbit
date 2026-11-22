import type { GraphDeltaState } from './graph-delta-state';

/**
 * Reads what {@link writeGraphDeltaState} wrote (`gd1:<fullSyncAt>:<link>`). A link anywhere but
 * Graph is never followed: the account's token goes only there.
 * @param text The stored text.
 * @returns Returns the state, or `undefined` for none or anything else.
 */
export function readGraphDeltaState(text: string | undefined): GraphDeltaState | undefined {
  const match: RegExpExecArray | null = /^gd1:(\d{1,16}):(https:\/\/graph\.microsoft\.com\/v1\.0\/.+)$/s.exec(
    text ?? '',
  );
  return match === null ? undefined : { fullSyncAt: Number(match[1]), link: match[2] ?? '' };
}
