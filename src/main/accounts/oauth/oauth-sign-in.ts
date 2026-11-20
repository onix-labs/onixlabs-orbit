import type { ExternalOpener } from '../../security/external-opener';
import type { ExternalUrlPolicy } from '../../security/external-url-policy';
import { buildAuthorizeUrl } from './build-authorize-url';
import { describeAuthorizeError } from './describe-authorize-error';
import { createPkcePair } from './create-pkce-pair';
import { createRandomState } from './create-random-state';
import type { LoopbackRedirect } from './loopback-redirect';
import type { LoopbackServer } from './loopback-server';
import type { OAuthClient } from './oauth-client';
import type { OAuthProviderConfig } from './oauth-provider-config';
import type { OAuthTokens } from './oauth-tokens';
import type { PkcePair } from './pkce-pair';
import { SignInCancelledError } from './sign-in-cancelled-error';
import { SignInFailedError } from './sign-in-failed-error';

/** How long the user has to finish signing in, in the browser. */
const signInTimeoutMilliseconds: number = 5 * 60_000;

/**
 * Signs in with OAuth 2.0 for native apps (RFC 8252): the provider's page opens in the user's own
 * browser, where their password manager and passkeys work and the address bar shows who is asking;
 * the browser comes back to a one-off loopback server; the `state` is checked; and the code is
 * redeemed with its PKCE verifier, so an intercepted code is useless.
 */
export class OAuthSignIn {
  public constructor(
    private readonly loopback: LoopbackServer,
    private readonly opener: ExternalOpener,
    private readonly urlPolicy: ExternalUrlPolicy,
    private readonly client: OAuthClient,
    private readonly timeoutMilliseconds: number = signInTimeoutMilliseconds,
  ) {}

  /**
   * @param config The provider.
   * @param signal Cancels the attempt.
   * @returns Returns the tokens.
   * @throws SignInCancelledError when the user cancelled, declined or took too long.
   * @throws SignInFailedError when the provider refused, or the redirect was not Orbit's own.
   */
  public async run(config: OAuthProviderConfig, signal: AbortSignal): Promise<OAuthTokens> {
    const pkce: PkcePair = createPkcePair();
    const state: string = createRandomState();
    const redirect: LoopbackRedirect = await this.loopback.open(config.redirectHost);
    try {
      const url: string = buildAuthorizeUrl(config, redirect.redirectUri, state, pkce.challenge);
      if (!this.urlPolicy.isAllowed(url)) {
        throw new SignInFailedError('The sign-in page is not an HTTPS address.');
      }
      await this.opener.open(url);
      const parameters: URLSearchParams = await redirect.waitForCallback(
        AbortSignal.any([signal, AbortSignal.timeout(this.timeoutMilliseconds)]),
      );
      const error: string | null = parameters.get('error');
      if (error === 'access_denied') {
        throw new SignInCancelledError();
      }
      if (error !== null) {
        throw new SignInFailedError(describeAuthorizeError(error, parameters.get('error_description')));
      }
      if (parameters.get('state') !== state) {
        throw new SignInFailedError('The sign-in came back without Orbit’s own state, so it was refused.');
      }
      const code: string | null = parameters.get('code');
      if (code === null || code === '') {
        throw new SignInFailedError('The provider did not send a sign-in code.');
      }
      return await this.client.exchangeCode(config, code, pkce.verifier, redirect.redirectUri);
    } finally {
      await redirect.close();
    }
  }
}
