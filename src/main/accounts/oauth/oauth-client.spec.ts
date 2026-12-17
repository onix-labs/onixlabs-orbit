import { describe, expect, it } from 'vitest';

import { HttpMethod } from '../../net/http-method';
import type { HttpRequest } from '../../net/http-request';
import { ScriptedHttpClient } from '../../net/scripted-http-client';
import { createGoogleOAuthConfig } from './create-google-oauth-config';
import { createMicrosoftOAuthConfig } from './create-microsoft-oauth-config';
import { OAuthClient } from './oauth-client';
import { OAuthGrantRefusedError } from './oauth-grant-refused-error';
import type { OAuthProviderConfig } from './oauth-provider-config';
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

  it('asks for mailbox settings at sign-in, so a new consent covers them', (): void => {
    expect(createMicrosoftOAuthConfig('11111111-2222-3333-4444-555555555555').scopes).toContain(
      'MailboxSettings.ReadWrite',
    );
  });

  it('leaves a scope Orbit added later out of a refresh until the account granted it', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient();
    for (let index: number = 0; index < 2; index++) {
      http.reply({
        method: HttpMethod.Post,
        url: /token$/,
        body: { access_token: 'a', refresh_token: 'rotated', expires_in: 3600, token_type: 'Bearer' },
      });
    }
    const client: OAuthClient = new OAuthClient(http, (): number => 0);
    const config: OAuthProviderConfig = createMicrosoftOAuthConfig('11111111-2222-3333-4444-555555555555');

    await client.refresh(config, 'old', 'openid https://graph.microsoft.com/Calendars.ReadWrite');
    await client.refresh(config, 'old', 'openid https://graph.microsoft.com/MailboxSettings.ReadWrite');

    const scopes: ReadonlyArray<string> = http.sent.map(
      (request: HttpRequest): string => new URLSearchParams(request.body ?? '').get('scope') ?? '',
    );
    expect(scopes[0]).toContain('Calendars.ReadWrite');
    expect(scopes[0]).not.toContain('MailboxSettings');
    expect(scopes[1]).toContain('MailboxSettings.ReadWrite');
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

  it('asks to sign in again when Microsoft wants multi-factor or consent', async (): Promise<void> => {
    for (const error of ['interaction_required', 'consent_required']) {
      const http: ScriptedHttpClient = new ScriptedHttpClient().reply({
        method: HttpMethod.Post,
        url: /token$/,
        status: 400,
        body: { error, error_description: 'AADSTS50076: detail' },
      });
      await expect(
        new OAuthClient(http, (): number => 0).refresh(
          createMicrosoftOAuthConfig('11111111-2222-3333-4444-555555555555'),
          'x',
        ),
      ).rejects.toBeInstanceOf(OAuthGrantRefusedError);
    }
  });

  it('says when the app registration is not a public client', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient().reply({
      method: HttpMethod.Post,
      url: /token$/,
      status: 401,
      body: { error: 'invalid_client', error_description: 'AADSTS7000218: client_assertion or client_secret' },
    });
    await expect(
      new OAuthClient(http, (): number => 0).exchangeCode(
        createMicrosoftOAuthConfig('11111111-2222-3333-4444-555555555555'),
        'code',
        'verifier',
        'http://localhost:5000',
      ),
    ).rejects.toThrow(/desktop app/);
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
