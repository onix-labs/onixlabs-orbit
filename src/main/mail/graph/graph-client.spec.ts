import type { AccountId } from '@shared/accounts/account-id';
import * as z from 'zod';
import { beforeEach, describe, expect, it } from 'vitest';

import { AccessTokenSource } from '../../accounts/access-token-source';
import { AccountSignInRequiredError } from '../../accounts/account-sign-in-required-error';
import { HttpMethod } from '../../net/http-method';
import type { HttpRequest } from '../../net/http-request';
import { ScriptedHttpClient } from '../../net/scripted-http-client';
import { asAccountId } from '../../testing/as-account-id';
import { GraphClient } from './graph-client';

class RotatingTokens extends AccessTokenSource {
  public readonly refused: Array<string> = [];
  public signInRefused: number = 0;
  private current: number = 1;

  public async getAccessToken(_accountId: AccountId, _scopes: ReadonlyArray<string>): Promise<string> {
    return Promise.resolve(`token-${String(this.current)}`);
  }

  public override async reportAccessTokenRefused(_accountId: AccountId, accessToken: string): Promise<void> {
    this.refused.push(accessToken);
    this.current++;
    await Promise.resolve();
  }

  public override async reportSignInRefused(_accountId: AccountId): Promise<void> {
    this.signInRefused++;
    await Promise.resolve();
  }
}

interface Identity {
  readonly id: string;
}

const identitySchema: z.ZodType<Identity> = z.object({ id: z.string() });

function authorizations(http: ScriptedHttpClient): ReadonlyArray<string | undefined> {
  return http.sent.map((request: HttpRequest): string | undefined => request.headers['authorization']);
}

describe('GraphClient sign-in', (): void => {
  let http: ScriptedHttpClient;
  let tokens: RotatingTokens;
  let client: GraphClient;

  beforeEach((): void => {
    http = new ScriptedHttpClient();
    tokens = new RotatingTokens();
    client = new GraphClient(http, tokens, asAccountId('account-outlook'));
  });

  it('refreshes a refused token once and carries on', async (): Promise<void> => {
    http
      .reply({ method: HttpMethod.Get, url: /\/me$/, status: 401 })
      .reply({ method: HttpMethod.Get, url: /\/me$/, body: { id: 'me' } });

    await expect(client.get('/me', identitySchema)).resolves.toEqual({ id: 'me' });

    expect(tokens.refused).toEqual(['token-1']);
    expect(authorizations(http)).toEqual(['Bearer token-1', 'Bearer token-2']);
    expect(tokens.signInRefused).toBe(0);
  });

  it('asks for a new sign-in when a fresh token is refused too, and tries no more', async (): Promise<void> => {
    http.reply({ method: HttpMethod.Get, url: /\/me$/, status: 401, repeat: true });

    await expect(client.get('/me', identitySchema)).rejects.toBeInstanceOf(AccountSignInRequiredError);

    expect(tokens.signInRefused).toBe(1);
    expect(http.sent).toHaveLength(2);
  });
});
