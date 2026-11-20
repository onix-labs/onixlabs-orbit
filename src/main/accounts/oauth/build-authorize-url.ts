import type { OAuthProviderConfig } from './oauth-provider-config';

/**
 * Builds the address of the provider's sign-in page for one attempt.
 * @param config The provider.
 * @param redirectUri The loopback address the provider sends the browser back to.
 * @param state The attempt's state.
 * @param challenge The PKCE challenge.
 * @returns Returns the address.
 */
export function buildAuthorizeUrl(
  config: OAuthProviderConfig,
  redirectUri: string,
  state: string,
  challenge: string,
): string {
  const url: URL = new URL(config.authorizeUrl);
  const parameters: Record<string, string> = {
    client_id: config.clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    scope: config.scopes.join(' '),
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    ...config.authorizeParameters,
  };
  for (const [name, value] of Object.entries(parameters)) {
    url.searchParams.set(name, value);
  }
  return url.toString();
}
