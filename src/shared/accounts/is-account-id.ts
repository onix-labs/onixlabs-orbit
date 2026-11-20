import type { AccountId } from './account-id';

/**
 * Checks that a value has the shape of an account id (`account-` followed by letters, digits or dashes).
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isAccountId(value: unknown): value is AccountId {
  return typeof value === 'string' && /^account-[a-z0-9-]{1,64}$/.test(value);
}
