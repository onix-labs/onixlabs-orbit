import { describe, expect, it } from 'vitest';

import { HttpMethod } from '../../net/http-method';
import { ScriptedHttpClient } from '../../net/scripted-http-client';
import { createGoogleOAuthConfig } from './create-google-oauth-config';
import { createMicrosoftOAuthConfig } from './create-microsoft-oauth-config';
import { OAuthClient } from './oauth-client';
import { OAuthGrantRefusedError } from './oauth-grant-refused-error';
import type { OAuthTokens } from './oauth-tokens';

describe('OAuthClient', (): void => {
  it('keeps the old refresh token when the provider does not rotate it', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient().reply({
      method: HttpMethod.Post,
      url: 'https://oauth2.googleapis.com/token',
      body: { access_token: 'new-access', expires_in: '3599', token_type: 'Bearer' },
    });
    const client: OAuthClient = new OAuthClient(http, (): number => 0);
    const tokens: OAuthTokens = await client.refresh(
      createGoogleOAuthConfig('id.apps.googleusercontent.com', 'secret'),
      'old-refresh',
    );
    expect(tokens).toMatchObject({ accessToken: 'new-access', refreshToken: 'old-refresh' });
    expect(tokens.expiresAt).toBe(3599_000 - 60_000);
    const body: URLSearchParams = new URLSearchParams(http.sent[0]?.body ?? '');
    expect(body.get('client_secret')).toBe('secret');
    expect(body.get('scope')).toBeNull();
  });

  it('names the scopes again when refreshing a Microsoft token', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient().reply({
      method: HttpMethod.Post,
      url: /token$/,
      body: { access_token: 'a', refresh_token: 'rotated', expires_in: 3600, token_type: 'Bearer' },
    });
    const tokens: OAuthTokens = await new OAuthClient(http, (): number => 0).refresh(
      createMicrosoftOAuthConfig('11111111-2222-3333-4444-555555555555'),
      'old',
    );
    expect(tokens.refreshToken).toBe('rotated');
    expect(new URLSearchParams(http.sent[0]?.body ?? '').get('scope')).toContain('offline_access');
  });

  it('reports a refused refresh token', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient().reply({
      method: HttpMethod.Post,
      url: /token$/,
      status: 400,
      body: { error: 'invalid_grant', error_description: 'AADSTS70000: secret detail' },
    });
    await expect(
      new OAuthClient(http, (): number => 0).refresh(
        createMicrosoftOAuthConfig('11111111-2222-3333-4444-555555555555'),
        'x',
      ),
    ).rejects.toBeInstanceOf(OAuthGrantRefusedError);
  });

  it('only revokes where the provider supports it', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient().reply({
      method: HttpMethod.Post,
      url: 'https://oauth2.googleapis.com/revoke',
    });
    const client: OAuthClient = new OAuthClient(http, (): number => 0);
    await expect(client.revoke(createMicrosoftOAuthConfig('11111111-2222-3333-4444-555555555555'), 't')).resolves.toBe(
      false,
    );
    await expect(client.revoke(createGoogleOAuthConfig('id.apps.googleusercontent.com', 's'), 't')).resolves.toBe(true);
  });
});
