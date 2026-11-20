import type { Account } from './account';
import { AccountCapability } from './account-capability';
import type { AccountId } from './account-id';
import { AccountProvider } from './account-provider';

import { isAccountId } from './is-account-id';

const pretendAccountId: string = 'account-pretend';

function asAccountId(value: string): AccountId {
  // A fixed literal, checked so that a typo fails loudly at start rather than quietly later.
  if (!isAccountId(value)) {
    throw new Error(`${value} is not an account id.`);
  }
  return value;
}

/**
 * The built-in pretend account: a realistic inbox that needs no sign-in, so the whole mail part works
 * before a real account is connected, and in tests. Mail only: it has no calendar or tasks.
 */
export const pretendAccount: Account = {
  id: asAccountId(pretendAccountId),
  provider: AccountProvider.Pretend,
  email: 'you@orbit.example',
  displayName: 'Pretend inbox',
  capabilities: [AccountCapability.Mail],
};
