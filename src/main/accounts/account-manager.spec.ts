import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import { isAccountId } from '@shared/accounts/is-account-id';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { SignInOutcome } from '@shared/accounts/sign-in-outcome';
import type { SignInResult } from '@shared/accounts/sign-in-result';
import { beforeEach, describe, expect, it } from 'vitest';

import { HttpMethod } from '../net/http-method';
import type { HttpRequest } from '../net/http-request';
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
import { AccountPasswordStore } from './account-password-store';
import { AccountStore } from './account-store';
import { AccountTokenStore } from './account-token-store';
import { ICloudCredentialCheck } from './icloud/icloud-credential-check';
import { iCloudCalDavEndpoint } from './icloud/icloud-caldav-endpoint';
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
  let passwords: AccountPasswordStore;
  let directory: OrbitAccountDirectory;
  let removedFromDirectory: Array<AccountId>;
  let manager: AccountManager;
  let changes: number;

  beforeEach(async (): Promise<void> => {
    database = await createMailTestDatabase();
    const secrets: SecretStore = new SecretStore(database, new MaskingEncryption());
    http = new ScriptedHttpClient();
    settings = new SignInSettingsStore(database, secrets, undefined);
    tokens = new AccountTokenStore(secrets);
    passwords = new AccountPasswordStore(secrets);
    const store: AccountStore = new AccountStore(database);
    const client: OAuthClient = new OAuthClient(http, (): number => 0);
    const browser: FakeBrowser = new FakeBrowser();
    directory = new OrbitAccountDirectory(store, tokens, passwords, settings, client, (): number => 0);
    removedFromDirectory = [];
    directory.onAccountRemoved(async (id: AccountId): Promise<void> => {
      removedFromDirectory.push(id);
      await Promise.resolve();
    });
    manager = new AccountManager(
      store,
      tokens,
      passwords,
      new ICloudCredentialCheck(http, iCloudCalDavEndpoint),
      settings,
      directory,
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

  function replyWithTokens(email: string, scope?: string): void {
    http.reply({
      method: HttpMethod.Post,
      url: /token$/,
      body: {
        access_token: 'access',
        refresh_token: 'refresh',
        expires_in: 3600,
        token_type: 'Bearer',
        ...(scope === undefined ? {} : { scope }),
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

  it('offers a reconnect to an account that signed in before Orbit asked for mailbox settings', async (): Promise<void> => {
    await settings.update({ microsoftClientId: '11111111-2222-3333-4444-555555555555' });
    replyWithTokens('ada@outlook.example', 'openid https://graph.microsoft.com/Calendars.ReadWrite');
    await manager.add(AccountProvider.Microsoft);

    const listed: ConnectedAccount | undefined = (await manager.list()).find(
      (account: ConnectedAccount): boolean => account.id === accountId('account-new'),
    );

    expect(listed).toMatchObject({ needsSignIn: false, needsNewPermission: true });
  });

  it('stops offering the reconnect once the account granted mailbox settings', async (): Promise<void> => {
    await settings.update({ microsoftClientId: '11111111-2222-3333-4444-555555555555' });
    replyWithTokens('ada@outlook.example', 'openid https://graph.microsoft.com/Calendars.ReadWrite');
    await manager.add(AccountProvider.Microsoft);
    replyWithTokens('ada@outlook.example', 'openid https://graph.microsoft.com/MailboxSettings.ReadWrite');

    await manager.reconnect(accountId('account-new'));

    const listed: ConnectedAccount | undefined = (await manager.list()).find(
      (account: ConnectedAccount): boolean => account.id === accountId('account-new'),
    );
    expect(listed?.needsNewPermission).toBeUndefined();
  });

  it('offers a reconnect to a Google account without Gmail settings, and not once granted', async (): Promise<void> => {
    await settings.update({ googleClientId: 'x.apps.googleusercontent.com', googleClientSecret: 'secret' });
    replyWithTokens('ada@gmail.example', 'openid https://mail.google.com/');
    await manager.add(AccountProvider.Google);
    const before: ConnectedAccount | undefined = (await manager.list()).find(
      (account: ConnectedAccount): boolean => account.id === accountId('account-new'),
    );
    replyWithTokens(
      'ada@gmail.example',
      'openid https://mail.google.com/ https://www.googleapis.com/auth/gmail.settings.basic',
    );

    await manager.reconnect(accountId('account-new'));

    const after: ConnectedAccount | undefined = (await manager.list()).find(
      (account: ConnectedAccount): boolean => account.id === accountId('account-new'),
    );
    expect(before?.needsNewPermission).toBe(true);
    expect(after?.needsNewPermission).toBeUndefined();
  });

  it('never offers the reconnect to the pretend account', async (): Promise<void> => {
    expect((await manager.list())[0]?.needsNewPermission).toBeUndefined();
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

  describe('iCloud', (): void => {
    const principal: string =
      '<?xml version="1.0"?><multistatus xmlns="DAV:"><response><href>/</href><propstat><prop><current-user-principal><href>/1234/principal/</href></current-user-principal></prop><status>HTTP/1.1 200 OK</status></propstat></response></multistatus>';
    const home: string =
      '<?xml version="1.0"?><multistatus xmlns="DAV:" xmlns:C="urn:ietf:params:xml:ns:caldav"><response><href>/1234/principal/</href><propstat><prop><C:calendar-home-set><href>https://p52-caldav.icloud.com:443/1234/calendars/</href></C:calendar-home-set><displayname>Matthew Layton</displayname></prop><status>HTTP/1.1 200 OK</status></propstat></response></multistatus>';

    function iCloudAccepts(): void {
      http.reply({ method: HttpMethod.Propfind, url: 'https://caldav.icloud.com/', status: 207, body: principal });
      http.reply({
        method: HttpMethod.Propfind,
        url: 'https://caldav.icloud.com/1234/principal/',
        status: 207,
        body: home,
      });
    }

    it('checks the password with iCloud, then keeps it only in the secret store', async (): Promise<void> => {
      iCloudAccepts();
      const result: SignInResult = await manager.connectICloud({
        email: 'matthew@icloud.com',
        password: 'abcd-efgh-ijkl-mnop',
      });
      expect(result).toMatchObject({
        outcome: SignInOutcome.Added,
        account: {
          id: 'account-new',
          provider: AccountProvider.ICloud,
          email: 'matthew@icloud.com',
          displayName: 'Matthew Layton',
          capabilities: ['mail', 'calendar'],
          needsSignIn: false,
        },
      });
      expect(http.sent.map((request: HttpRequest): string => request.headers['Authorization'] ?? '')).toEqual([
        `Basic ${Buffer.from('matthew@icloud.com:abcd-efgh-ijkl-mnop').toString('base64')}`,
        `Basic ${Buffer.from('matthew@icloud.com:abcd-efgh-ijkl-mnop').toString('base64')}`,
      ]);
      await expect(directory.getPassword(accountId('account-new'))).resolves.toBe('abcd-efgh-ijkl-mnop');
      const rows: ReadonlyArray<SqliteRow> = await database.query('SELECT * FROM mail_accounts', []);
      expect(JSON.stringify(rows)).not.toContain('abcd-efgh');
      expect(changes).toBe(1);
    });

    it('saves nothing when iCloud refuses the password', async (): Promise<void> => {
      http.reply({ method: HttpMethod.Propfind, url: 'https://caldav.icloud.com/', status: 401, body: '' });
      const result: SignInResult = await manager.connectICloud({
        email: 'matthew@icloud.com',
        password: 'abcd-efgh-ijkl-mnop',
      });
      expect(result.outcome).toBe(SignInOutcome.Failed);
      expect(result.message).toContain('refused');
      expect(await manager.list()).toHaveLength(1);
      await expect(passwords.read(accountId('account-new'))).resolves.toBeUndefined();
      expect(changes).toBe(0);
    });

    it('saves nothing when iCloud cannot be reached', async (): Promise<void> => {
      http.reply({ method: HttpMethod.Propfind, url: 'https://caldav.icloud.com/', status: 500, body: '' });
      const result: SignInResult = await manager.connectICloud({
        email: 'matthew@icloud.com',
        password: 'abcd-efgh-ijkl-mnop',
      });
      expect(result).toMatchObject({ outcome: SignInOutcome.Failed });
      expect(result.message).toContain('Nothing was saved');
      expect(await manager.list()).toHaveLength(1);
    });

    it('signs in again with a new password after the old one was refused', async (): Promise<void> => {
      iCloudAccepts();
      await manager.connectICloud({ email: 'matthew@icloud.com', password: 'abcd-efgh-ijkl-mnop' });
      await directory.reportPasswordRefused(accountId('account-new'));
      expect(
        (await manager.list()).find((account: ConnectedAccount): boolean => account.id === 'account-new')?.needsSignIn,
      ).toBe(true);
      await expect(directory.getPassword(accountId('account-new'))).resolves.toBeUndefined();
      await expect(manager.reconnect(accountId('account-new'))).resolves.toMatchObject({
        outcome: SignInOutcome.Failed,
      });
      expect(
        (
          await manager.connectICloud({
            email: 'other@icloud.com',
            password: 'qrst-uvwx-yzab-cdef',
            accountId: accountId('account-new'),
          })
        ).outcome,
      ).toBe(SignInOutcome.Failed);
      iCloudAccepts();
      const again: SignInResult = await manager.connectICloud({
        email: 'Matthew@iCloud.com',
        password: 'qrst-uvwx-yzab-cdef',
        accountId: accountId('account-new'),
      });
      expect(again).toMatchObject({ outcome: SignInOutcome.Reconnected, account: { needsSignIn: false } });
      await expect(directory.getPassword(accountId('account-new'))).resolves.toBe('qrst-uvwx-yzab-cdef');
    });

    it('deletes the password when the account is removed, and tells the parts', async (): Promise<void> => {
      iCloudAccepts();
      await manager.connectICloud({ email: 'matthew@icloud.com', password: 'abcd-efgh-ijkl-mnop' });
      await expect(manager.remove(accountId('account-new'))).resolves.toBe(true);
      await expect(passwords.read(accountId('account-new'))).resolves.toBeUndefined();
      expect(removedFromDirectory).toEqual(['account-new']);
    });
  });
});
