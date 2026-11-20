import type { AccountProvider } from '@shared/accounts/account-provider';

import type { LoopbackHost } from './loopback-host';

/**
 * How to sign in to one provider with OAuth 2.0 (authorization code with PKCE).
 */
export interface OAuthProviderConfig {
  readonly provider: AccountProvider;
  readonly authorizeUrl: string;
  readonly tokenUrl: string;
  /** The RFC 7009 revocation endpoint, when the provider has one. Microsoft has none for this kind of app. */
  readonly revokeUrl: string | undefined;
  readonly clientId: string;
  /** Google gives desktop apps a "secret" that is not really one; Microsoft public clients have none. */
  readonly clientSecret: string | undefined;
  readonly scopes: ReadonlyArray<string>;
  readonly redirectHost: LoopbackHost;
  /** Extra query parameters for the sign-in page. */
  readonly authorizeParameters: Readonly<Record<string, string>>;
  /** Whether a refresh must name the scopes again (Microsoft's does). */
  readonly scopeOnRefresh: boolean;
}
