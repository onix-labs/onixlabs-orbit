import type { Account } from '@shared/accounts/account';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import { isAccountId } from '@shared/accounts/is-account-id';

function accountId(value: string): AccountId {
  if (!isAccountId(value)) {
    throw new Error('Not an account id.');
  }
  return value;
}

/**
 * The accounts tests connect: Outlook.com and iCloud, as the user has them.
 */
export const testAccounts: ReadonlyArray<Account> = [
  {
    id: accountId('account-outlook'),
    provider: AccountProvider.Microsoft,
    email: 'matthew@outlook.com',
    displayName: 'Matthew Layton',
    capabilities: [AccountCapability.Mail, AccountCapability.Calendar],
  },
  {
    id: accountId('account-icloud'),
    provider: AccountProvider.ICloud,
    email: 'matthew@icloud.com',
    displayName: 'Matthew Layton',
    capabilities: [AccountCapability.Mail, AccountCapability.Calendar],
  },
];
