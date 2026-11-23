import { randomBytes } from 'node:crypto';

import { isLocalDraftId } from '@shared/mail/is-local-draft-id';
import type { LocalDraftId } from '@shared/mail/local-draft-id';

/**
 * Makes an id for a message being written.
 * @returns Returns `draft-` and 128 random bits.
 */
export function createLocalDraftId(): LocalDraftId {
  const id: string = `draft-${randomBytes(16).toString('hex')}`;
  if (!isLocalDraftId(id)) {
    throw new Error('A new draft id did not have the expected shape.');
  }
  return id;
}
