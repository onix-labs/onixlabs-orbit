import type { StagedEventFileId } from './staged-event-file-id';

const pattern: RegExp = /^event-file-[0-9a-f]{32}$/;

/**
 * Checks that a value has the shape of a staged event file's id: `event-file-` and 128 random bits.
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isStagedEventFileId(value: unknown): value is StagedEventFileId {
  return typeof value === 'string' && pattern.test(value);
}
