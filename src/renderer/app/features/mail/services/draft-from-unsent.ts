import { formatAddressList } from '@shared/mail/format-address-list';
import type { UnsentDraft } from '@shared/mail/unsent-draft';

import type { ComposeDraft } from './compose-draft';

/**
 * Carries on with a message the user was writing when Orbit last closed.
 * @param unsent The message as it was kept.
 * @returns Returns what the compose window starts with.
 */
export function draftFromUnsent(unsent: UnsentDraft): ComposeDraft {
  return {
    mode: unsent.mail.mode,
    accountId: unsent.mail.accountId,
    original: unsent.mail.original,
    to: formatAddressList(unsent.mail.to),
    cc: formatAddressList(unsent.mail.cc),
    bcc: formatAddressList(unsent.mail.bcc),
    subject: unsent.mail.subject,
    body: unsent.mail.body,
    localId: unsent.localId,
    remoteId: unsent.remoteId,
  };
}
