import { AccountProvider } from '@shared/accounts/account-provider';

import { LoopbackHost } from './loopback-host';
import { microsoftLaterScopes } from './microsoft-later-scopes';
import { microsoftScopes } from './microsoft-scopes';
import type { OAuthProviderConfig } from './oauth-provider-config';

const authority: string = 'https://login.microsoftonline.com/common/oauth2/v2.0';

/**
 * Sign-in for Microsoft accounts, personal (Outlook.com) and work or school (Microsoft 365), through
 * the `common` authority.
 * @param clientId The app registration's client id.
 * @returns Returns the configuration.
 */
export function createMicrosoftOAuthConfig(clientId: string): OAuthProviderConfig {
  return {
    provider: AccountProvider.Microsoft,
    authorizeUrl: `${authority}/authorize`,
    tokenUrl: `${authority}/token`,
    revokeUrl: undefined,
    clientId,
    clientSecret: undefined,
    scopes: microsoftScopes,
    laterScopes: microsoftLaterScopes,
    redirectHost: LoopbackHost.Localhost,
    authorizeParameters: { response_mode: 'query', prompt: 'select_account' },
    scopeOnRefresh: true,
  };
}
