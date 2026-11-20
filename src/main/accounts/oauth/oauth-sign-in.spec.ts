import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { HttpMethod } from '../../net/http-method';
import type { HttpRequest } from '../../net/http-request';
import { ScriptedHttpClient } from '../../net/scripted-http-client';
import { ExternalUrlPolicy } from '../../security/external-url-policy';
import { FakeBrowser } from '../../testing/fake-browser';
import { FakeLoopbackServer } from '../../testing/fake-loopback-server';
import { createMicrosoftOAuthConfig } from './create-microsoft-oauth-config';
import { OAuthClient } from './oauth-client';
import type { OAuthProviderConfig } from './oauth-provider-config';
import { OAuthSignIn } from './oauth-sign-in';
import type { OAuthTokens } from './oauth-tokens';
import { SignInCancelledError } from './sign-in-cancelled-error';
import { SignInFailedError } from './sign-in-failed-error';

const config: OAuthProviderConfig = createMicrosoftOAuthConfig('11111111-2222-3333-4444-555555555555');
const tokenUrl: string = 'https://login.microsoftonline.com/common/oauth2/v2.0/token';

interface SignInFixture {
  readonly http: ScriptedHttpClient;
  readonly signIn: OAuthSignIn;
  readonly loopback: FakeLoopbackServer;
}

function setUp(browser: FakeBrowser): SignInFixture {
  const http: ScriptedHttpClient = new ScriptedHttpClient().reply({
    method: HttpMethod.Post,
    url: tokenUrl,
    body: {
      access_token: 'access',
      refresh_token: 'refresh',
      expires_in: 3600,
      token_type: 'Bearer',
      id_token: 'x.y.z',
    },
  });
  const loopback: FakeLoopbackServer = new FakeLoopbackServer(browser);
  const signIn: OAuthSignIn = new OAuthSignIn(
    loopback,
    browser,
    new ExternalUrlPolicy(),
    new OAuthClient(http, (): number => 1_000_000),
  );
  return { http, signIn, loopback };
}

describe('OAuthSignIn', (): void => {
  it('opens the sign-in page in the browser with PKCE and Orbit’s scopes', async (): Promise<void> => {
    const browser: FakeBrowser = new FakeBrowser();
    const { http, signIn } = setUp(browser);
    const tokens: OAuthTokens = await signIn.run(config, new AbortController().signal);
    expect(tokens.accessToken).toBe('access');
    const page: URL = new URL(browser.opened[0] ?? '');
    expect(page.origin + page.pathname).toBe('https://login.microsoftonline.com/common/oauth2/v2.0/authorize');
    expect(page.searchParams.get('redirect_uri')).toBe('http://localhost:50123');
    expect(page.searchParams.get('code_challenge_method')).toBe('S256');
    expect(page.searchParams.get('scope')).toContain('Mail.Send');
    const request: HttpRequest | undefined = http.sent[0];
    const body: URLSearchParams = new URLSearchParams(request?.body ?? '');
    const verifier: string = body.get('code_verifier') ?? '';
    expect(createHash('sha256').update(verifier).digest('base64url')).toBe(page.searchParams.get('code_challenge'));
    expect(body.get('code')).toBe('the-code');
    expect(body.get('client_secret')).toBeNull();
  });

  it('refuses a redirect that does not carry its own state', async (): Promise<void> => {
    const browser: FakeBrowser = new FakeBrowser(
      (): URLSearchParams => new URLSearchParams({ code: 'stolen', state: 'forged' }),
    );
    const { http, signIn, loopback } = setUp(browser);
    await expect(signIn.run(config, new AbortController().signal)).rejects.toBeInstanceOf(SignInFailedError);
    expect(http.sent).toHaveLength(0);
    expect(loopback.redirects[0]?.closed).toBe(true);
  });

  it('treats a declined consent as cancelled', async (): Promise<void> => {
    const browser: FakeBrowser = new FakeBrowser(
      (url: URL): URLSearchParams =>
        new URLSearchParams({ error: 'access_denied', state: url.searchParams.get('state') ?? '' }),
    );
    const { signIn } = setUp(browser);
    await expect(signIn.run(config, new AbortController().signal)).rejects.toBeInstanceOf(SignInCancelledError);
  });

  it('explains a Microsoft app registration that only takes personal accounts', async (): Promise<void> => {
    const browser: FakeBrowser = new FakeBrowser(
      (url: URL): URLSearchParams =>
        new URLSearchParams({
          error: 'invalid_request',
          error_description: 'AADSTS9002331: Application is configured for use by Microsoft Account users only.',
          state: url.searchParams.get('state') ?? '',
        }),
    );
    const { signIn } = setUp(browser);
    await expect(signIn.run(config, new AbortController().signal)).rejects.toThrow(/supported account types/);
  });
});
