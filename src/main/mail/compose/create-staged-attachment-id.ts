import { randomBytes } from 'node:crypto';

import { isStagedAttachmentId } from '@shared/mail/is-staged-attachment-id';
import type { StagedAttachmentId } from '@shared/mail/staged-attachment-id';

/**
 * Makes a staged file's id from 128 random bits, so a window can't guess another's.
 * @returns Returns the id.
 */
export function createStagedAttachmentId(): StagedAttachmentId {
  const id: string = `staged-${randomBytes(16).toString('hex')}`;
  if (!isStagedAttachmentId(id)) {
    throw new Error('A new staged attachment id did not have the expected shape.');
  }
  return id;
}
