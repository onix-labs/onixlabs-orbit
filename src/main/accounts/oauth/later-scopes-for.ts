import { AccountProvider } from '@shared/accounts/account-provider';

import { googleLaterScopes } from './google-later-scopes';
import { microsoftLaterScopes } from './microsoft-later-scopes';

/**
 * The scopes Orbit added for a provider after accounts were connected, which an account may lack.
 * @param provider The account's provider.
 * @returns Returns them; none for providers that sign in with a password.
 */
export function laterScopesFor(provider: AccountProvider): ReadonlyArray<string> {
  switch (provider) {
    case AccountProvider.Microsoft:
      return microsoftLaterScopes;
    case AccountProvider.Google:
      return googleLaterScopes;
    case AccountProvider.Pretend:
    case AccountProvider.ICloud:
    case AccountProvider.Imap:
    case AccountProvider.CalDav:
      return [];
  }
}
