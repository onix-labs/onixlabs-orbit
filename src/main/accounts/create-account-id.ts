import { randomBytes } from 'node:crypto';

import type { AccountId } from '@shared/accounts/account-id';
import { isAccountId } from '@shared/accounts/is-account-id';

/**
 * Makes a new, random account id.
 * @returns Returns the id.
 */
export function createAccountId(): AccountId {
  const id: string = `account-${randomBytes(8).toString('hex')}`;
  if (!isAccountId(id)) {
    throw new Error('A new account id did not have the expected shape.');
  }
  return id;
}
