import { randomBytes } from 'node:crypto';

import { isStagedEventFileId } from '@shared/calendar/files/is-staged-event-file-id';
import type { StagedEventFileId } from '@shared/calendar/files/staged-event-file-id';

/**
 * Makes a staged event file's id from 128 random bits, so a window can't guess another's.
 * @returns Returns the id.
 */
export function createStagedEventFileId(): StagedEventFileId {
  const id: string = `event-file-${randomBytes(16).toString('hex')}`;
  if (!isStagedEventFileId(id)) {
    throw new Error('A new staged event file id did not have the expected shape.');
  }
  return id;
}
