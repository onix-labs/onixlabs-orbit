import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import { isAccountId } from '@shared/accounts/is-account-id';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { SignInOutcome } from '@shared/accounts/sign-in-outcome';
import type { SignInResult } from '@shared/accounts/sign-in-result';
import { beforeEach, describe, expect, it } from 'vitest';

import { HttpMethod } from '../net/http-method';
import { ScriptedHttpClient } from '../net/scripted-http-client';
import { SecretStore } from '../secrets/secret-store';
import { ExternalUrlPolicy } from '../security/external-url-policy';
import type { InProcessDatabase } from '../storage/in-process-database';
import type { SqliteRow } from '../storage/sqlite-row';
import { createIdToken } from '../testing/create-id-token';
import { createMailTestDatabase } from '../testing/create-mail-test-database';
import { createSilentLogger } from '../testing/create-silent-logger';
import { FakeBrowser } from '../testing/fake-browser';
import { FakeLoopbackServer } from '../testing/fake-loopback-server';
import { MaskingEncryption } from '../testing/masking-encryption';
import { AccountManager } from './account-manager';
import { AccountStore } from './account-store';
import { AccountTokenStore } from './account-token-store';
import { OAuthClient } from './oauth/oauth-client';
import { OAuthSignIn } from './oauth/oauth-sign-in';
import { OrbitAccountDirectory } from './orbit-account-directory';
import { SignInSettingsStore } from './sign-in-settings-store';

function accountId(value: string): AccountId {
  if (!isAccountId(value)) {
    throw new Error(value);
  }
  return value;
}

describe('AccountManager', (): void => {
  let database: InProcessDatabase;
  let http: ScriptedHttpClient;
  let settings: SignInSettingsStore;
  let tokens: AccountTokenStore;
  let manager: AccountManager;
  let changes: number;

  beforeEach(async (): Promise<void> => {
    database = await createMailTestDatabase();
    const secrets: SecretStore = new SecretStore(database, new MaskingEncryption());
    http = new ScriptedHttpClient();
    settings = new SignInSettingsStore(database, secrets, undefined);
    tokens = new AccountTokenStore(secrets);
    const store: AccountStore = new AccountStore(database);
    const client: OAuthClient = new OAuthClient(http, (): number => 0);
    const browser: FakeBrowser = new FakeBrowser();
    manager = new AccountManager(
      store,
      tokens,
      settings,
      new OrbitAccountDirectory(store, tokens, settings, client, (): number => 0),
      new OAuthSignIn(new FakeLoopbackServer(browser), browser, new ExternalUrlPolicy(), client),
      client,
      (): AccountId => accountId('account-new'),
      (): number => 0,
      createSilentLogger(),
    );
    changes = 0;
    manager.onChanged((): void => {
      changes++;
    });
  });

  function replyWithTokens(email: string): void {
    http.reply({
      method: HttpMethod.Post,
      url: /token$/,
      body: {
        access_token: 'access',
        refresh_token: 'refresh',
        expires_in: 3600,
        token_type: 'Bearer',
        id_token: createIdToken({ sub: '1', email, name: 'Ada Lovelace' }),
      },
    });
  }

  it('starts with the pretend account', async (): Promise<void> => {
    expect((await manager.list()).map((account: ConnectedAccount): AccountId => account.id)).toEqual([
      pretendAccount.id,
    ]);
  });

  it('asks for the app registration before signing in to Microsoft', async (): Promise<void> => {
    const result: SignInResult = await manager.add(AccountProvider.Microsoft);
    expect(result.outcome).toBe(SignInOutcome.NotConfigured);
    expect(http.sent).toHaveLength(0);
  });

  it('connects a Microsoft account, keeping its tokens encrypted', async (): Promise<void> => {
    await settings.update({ microsoftClientId: '11111111-2222-3333-4444-555555555555' });
    replyWithTokens('ada@outlook.example');
    const result: SignInResult = await manager.add(AccountProvider.Microsoft);
    expect(result).toMatchObject({
      outcome: SignInOutcome.Added,
      account: { id: 'account-new', email: 'ada@outlook.example', displayName: 'Ada Lovelace', needsSignIn: false },
    });
    expect(changes).toBe(1);
    expect((await tokens.read(accountId('account-new')))?.refreshToken).toBe('refresh');
    const rows: ReadonlyArray<SqliteRow> = await database.query(
      "SELECT * FROM mail_accounts WHERE id = 'account-new'",
      [],
    );
    expect(JSON.stringify(rows)).not.toContain('refresh');
  });

  it('signs the same account in again rather than adding it twice', async (): Promise<void> => {
    await settings.update({ microsoftClientId: '11111111-2222-3333-4444-555555555555' });
    replyWithTokens('ada@outlook.example');
    await manager.add(AccountProvider.Microsoft);
    replyWithTokens('ADA@outlook.example');
    const again: SignInResult = await manager.add(AccountProvider.Microsoft);
    expect(again.outcome).toBe(SignInOutcome.Reconnected);
    expect(await manager.list()).toHaveLength(2);
  });

  it('removes an account, revoking Google tokens and clearing what parts keep', async (): Promise<void> => {
    await settings.update({ googleClientId: 'x.apps.googleusercontent.com', googleClientSecret: 'secret' });
    replyWithTokens('ada@gmail.example');
    await manager.add(AccountProvider.Google);
    http.reply({ method: HttpMethod.Post, url: 'https://oauth2.googleapis.com/revoke' });
    const cleared: Array<AccountId> = [];
    manager.onRemoved(async (id: AccountId): Promise<void> => {
      cleared.push(id);
      await Promise.resolve();
    });
    await expect(manager.remove(accountId('account-new'))).resolves.toBe(true);
    expect(http.sentTo(/revoke$/)).toHaveLength(1);
    expect(cleared).toEqual(['account-new']);
    await expect(tokens.read(accountId('account-new'))).resolves.toBeUndefined();
    expect(await manager.list()).toHaveLength(1);
  });

  it('adds the pretend account back after it was removed', async (): Promise<void> => {
    await manager.remove(pretendAccount.id);
    expect(await manager.list()).toHaveLength(0);
    await expect(manager.add(AccountProvider.Pretend)).resolves.toMatchObject({ outcome: SignInOutcome.Added });
  });
});
