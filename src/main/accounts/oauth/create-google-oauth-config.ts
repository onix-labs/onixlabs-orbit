import { AccountProvider } from '@shared/accounts/account-provider';

import { googleLaterScopes } from './google-later-scopes';
import { googleScopes } from './google-scopes';
import { LoopbackHost } from './loopback-host';
import type { OAuthProviderConfig } from './oauth-provider-config';

/**
 * Sign-in for Google accounts with a "Desktop app" OAuth client. `access_type=offline` and
 * `prompt=consent` make Google issue a refresh token every time.
 * @param clientId The OAuth client's id.
 * @param clientSecret The OAuth client's secret.
 * @returns Returns the configuration.
 */
export function createGoogleOAuthConfig(clientId: string, clientSecret: string): OAuthProviderConfig {
  return {
    provider: AccountProvider.Google,
    authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    revokeUrl: 'https://oauth2.googleapis.com/revoke',
    clientId,
    clientSecret,
    scopes: googleScopes,
    laterScopes: googleLaterScopes,
    redirectHost: LoopbackHost.Ipv4,
    authorizeParameters: { access_type: 'offline', prompt: 'consent select_account' },
    scopeOnRefresh: false,
  };
}
