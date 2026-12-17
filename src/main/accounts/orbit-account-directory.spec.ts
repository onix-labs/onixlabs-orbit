import type { Account } from '@shared/accounts/account';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import { AccountCapability } from '@shared/accounts/account-capability';
import { isAccountId } from '@shared/accounts/is-account-id';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { beforeEach, describe, expect, it } from 'vitest';

import { HttpMethod } from '../net/http-method';
import { ScriptedHttpClient } from '../net/scripted-http-client';
import { SecretStore } from '../secrets/secret-store';
import type { InProcessDatabase } from '../storage/in-process-database';
import { createMailTestDatabase } from '../testing/create-mail-test-database';
import { MaskingEncryption } from '../testing/masking-encryption';
import { AccountPasswordStore } from './account-password-store';
import { AccountSignInRequiredError } from './account-sign-in-required-error';
import { AccountStore } from './account-store';
import { AccountTokenStore } from './account-token-store';
import { OAuthClient } from './oauth/oauth-client';
import { OrbitAccountDirectory } from './orbit-account-directory';
import { SignInSettingsStore } from './sign-in-settings-store';

function accountId(value: string): AccountId {
  if (!isAccountId(value)) {
    throw new Error(value);
  }
  return value;
}

const outlook: AccountId = accountId('account-outlook');

describe('OrbitAccountDirectory', (): void => {
  let database: InProcessDatabase;
  let http: ScriptedHttpClient;
  let tokens: AccountTokenStore;
  let accounts: AccountStore;
  let directory: OrbitAccountDirectory;
  let now: number;

  beforeEach(async (): Promise<void> => {
    database = await createMailTestDatabase();
    const secrets: SecretStore = new SecretStore(database, new MaskingEncryption());
    http = new ScriptedHttpClient();
    tokens = new AccountTokenStore(secrets);
    accounts = new AccountStore(database);
    const settings: SignInSettingsStore = new SignInSettingsStore(database, secrets, undefined);
    await settings.update({ microsoftClientId: '11111111-2222-3333-4444-555555555555' });
    now = 1_000;
    directory = new OrbitAccountDirectory(
      accounts,
      tokens,
      new AccountPasswordStore(secrets),
      settings,
      new OAuthClient(http, (): number => now),
      (): number => now,
    );
    await accounts.save(
      {
        id: outlook,
        provider: AccountProvider.Microsoft,
        email: 'ada@outlook.example',
        displayName: 'Ada',
        capabilities: [AccountCapability.Mail, AccountCapability.Calendar],
      },
      now,
    );
    await tokens.save(outlook, { accessToken: 'old-access', refreshToken: 'refresh-1', expiresAt: 5_000, scope: '' });
  });

  it('lists accounts by capability, the pretend account for mail only', async (): Promise<void> => {
    expect((await directory.list(AccountCapability.Mail)).map((account: Account): AccountId => account.id)).toEqual([
      pretendAccount.id,
      outlook,
    ]);
    expect((await directory.list(AccountCapability.Calendar)).map((account: Account): AccountId => account.id)).toEqual(
      [outlook],
    );
  });

  it('hands out a current token without refreshing', async (): Promise<void> => {
    await expect(directory.getAccessToken(outlook, ['Mail.Read'])).resolves.toBe('old-access');
    expect(http.sent).toHaveLength(0);
  });

  it('refreshes an expired token once for concurrent callers and keeps the rotated refresh token', async (): Promise<void> => {
    now = 10_000;
    http.reply({
      method: HttpMethod.Post,
      url: /token$/,
      body: { access_token: 'new-access', refresh_token: 'refresh-2', expires_in: 3600, token_type: 'Bearer' },
    });
    const [first, second] = await Promise.all([
      directory.getAccessToken(outlook, []),
      directory.getAccessToken(outlook, []),
    ]);
    expect([first, second]).toEqual(['new-access', 'new-access']);
    expect(http.sent).toHaveLength(1);
    expect((await tokens.read(outlook))?.refreshToken).toBe('refresh-2');
  });

  it('keeps an account connected before mailbox settings signed in, not naming them on refresh', async (): Promise<void> => {
    now = 10_000;
    await tokens.save(outlook, {
      accessToken: 'old-access',
      refreshToken: 'refresh-1',
      expiresAt: 5_000,
      scope: 'openid https://graph.microsoft.com/Calendars.ReadWrite',
    });
    http.reply({
      method: HttpMethod.Post,
      url: /token$/,
      body: { access_token: 'new-access', refresh_token: 'refresh-2', expires_in: 3600, token_type: 'Bearer' },
    });

    await expect(directory.getAccessToken(outlook, [])).resolves.toBe('new-access');

    expect(new URLSearchParams(http.sent[0]?.body ?? '').get('scope')).not.toContain('MailboxSettings');
    await expect(directory.hasGrantedScope(outlook, 'MailboxSettings.ReadWrite')).resolves.toBe(false);
    expect((await accounts.get(outlook))?.needsSignIn).toBe(false);
  });

  it('says which scopes an account granted', async (): Promise<void> => {
    await tokens.save(outlook, {
      accessToken: 'old-access',
      refreshToken: 'refresh-1',
      expiresAt: 5_000,
      scope: 'openid https://graph.microsoft.com/MailboxSettings.ReadWrite',
    });

    await expect(directory.hasGrantedScope(outlook, 'MailboxSettings.ReadWrite')).resolves.toBe(true);
    await expect(directory.hasGrantedScope(pretendAccount.id, 'MailboxSettings.ReadWrite')).resolves.toBe(false);
  });

  it('marks the account as needing sign-in when the refresh token is refused', async (): Promise<void> => {
    now = 10_000;
    http.reply({ method: HttpMethod.Post, url: /token$/, status: 400, body: { error: 'invalid_grant' } });
    const lapsed: Array<AccountId> = [];
    directory.onLapsed((id: AccountId): void => {
      lapsed.push(id);
    });
    await expect(directory.getAccessToken(outlook, [])).rejects.toBeInstanceOf(AccountSignInRequiredError);
    expect((await accounts.get(outlook))?.needsSignIn).toBe(true);
    expect(lapsed).toEqual([outlook]);
    await expect(directory.getAccessToken(outlook, [])).rejects.toBeInstanceOf(AccountSignInRequiredError);
    expect(http.sent).toHaveLength(1);
  });

  it('refreshes a token a service refused before it expired, rather than handing it out again', async (): Promise<void> => {
    http.reply({
      method: HttpMethod.Post,
      url: /token$/,
      body: { access_token: 'new-access', refresh_token: 'refresh-2', expires_in: 3600, token_type: 'Bearer' },
    });

    await directory.reportAccessTokenRefused(outlook, 'old-access');

    await expect(directory.getAccessToken(outlook, [])).resolves.toBe('new-access');
    await expect(directory.getAccessToken(outlook, [])).resolves.toBe('new-access');
    expect(http.sent).toHaveLength(1);
  });

  it('asks the user to sign in again when the sign-in itself was refused', async (): Promise<void> => {
    const lapsed: Array<AccountId> = [];
    directory.onLapsed((id: AccountId): void => {
      lapsed.push(id);
    });

    await directory.reportSignInRefused(outlook);

    expect((await accounts.get(outlook))?.needsSignIn).toBe(true);
    expect(lapsed).toEqual([outlook]);
    await expect(directory.getAccessToken(outlook, [])).rejects.toBeInstanceOf(AccountSignInRequiredError);
  });

  it('never lapses the pretend account', async (): Promise<void> => {
    await directory.reportSignInRefused(pretendAccount.id);

    expect((await accounts.get(pretendAccount.id))?.needsSignIn).toBe(false);
  });
});
