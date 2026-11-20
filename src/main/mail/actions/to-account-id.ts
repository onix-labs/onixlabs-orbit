import type { AccountId } from '@shared/accounts/account-id';
import { isAccountId } from '@shared/accounts/is-account-id';

import { MailNotFoundError } from '../errors/mail-not-found-error';

/**
 * Turns the account id an agent gave into an account id.
 * @param value The id, as given.
 * @returns Returns the id.
 * @throws MailNotFoundError when it is not an account id.
 */
export function toAccountId(value: string): AccountId {
  if (!isAccountId(value)) {
    throw new MailNotFoundError('That is not an account Orbit knows.');
  }
  return value;
}
