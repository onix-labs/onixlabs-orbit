import type { AccountId } from '@shared/accounts/account-id';
import { isAccountId } from '@shared/accounts/is-account-id';

/**
 * Brands a literal as an account id in a test, failing loudly when it has the wrong shape.
 * @param value The literal.
 * @returns Returns the id.
 */
export function asAccountId(value: string): AccountId {
  if (!isAccountId(value)) {
    throw new Error(`${value} is not an account id.`);
  }
  return value;
}
