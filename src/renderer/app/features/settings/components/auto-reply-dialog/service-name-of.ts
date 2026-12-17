import { AccountProvider } from '@shared/accounts/account-provider';

/**
 * What the user calls the service that keeps an account's out-of-office reply and rules.
 * @param provider The account's provider.
 * @returns Returns its name.
 */
export function serviceNameOf(provider: AccountProvider): string {
  switch (provider) {
    case AccountProvider.Microsoft:
      return 'Outlook';
    case AccountProvider.Google:
      return 'Gmail';
    case AccountProvider.Pretend:
      return 'The pretend inbox';
    case AccountProvider.ICloud:
    case AccountProvider.Imap:
    case AccountProvider.CalDav:
      return 'The mail service';
  }
}
