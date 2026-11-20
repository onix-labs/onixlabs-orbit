import { isAccountId } from '@shared/accounts/is-account-id';
import { isMailMessageId } from '@shared/mail/is-mail-message-id';
import type { MessageRef } from '@shared/mail/message-ref';

import { MailNotFoundError } from '../errors/mail-not-found-error';

/**
 * Turns the ids an agent gave into a message reference.
 * @param accountId The account id, as given.
 * @param messageId The message id, as given.
 * @returns Returns the reference.
 * @throws MailNotFoundError when either is not an id.
 */
export function toMessageRef(accountId: string, messageId: string): MessageRef {
  if (!isAccountId(accountId) || !isMailMessageId(messageId)) {
    throw new MailNotFoundError('That is not a message Orbit knows.');
  }
  return { accountId, messageId };
}
