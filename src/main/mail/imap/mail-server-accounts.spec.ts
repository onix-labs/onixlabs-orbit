import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import { SignInOutcome } from '@shared/accounts/sign-in-outcome';
import type { SignInResult } from '@shared/accounts/sign-in-result';
import { ConnectionSecurity } from '@shared/mail/connection-security';
import type { MailServerSettings } from '@shared/mail/mail-server-settings';
import { beforeEach, describe, expect, it } from 'vitest';

import { AccountPasswordStore } from '../../accounts/account-password-store';
import { AccountStore } from '../../accounts/account-store';
import { NetworkError } from '../../net/network-error';
import { SecretStore } from '../../secrets/secret-store';
import type { InProcessDatabase } from '../../storage/in-process-database';
import { asAccountId } from '../../testing/as-account-id';
import { createMailTestDatabase } from '../../testing/create-mail-test-database';
import { createSilentLogger } from '../../testing/create-silent-logger';
import { MaskingEncryption } from '../../testing/masking-encryption';
import { ImapSignInRefusedError } from './imap-sign-in-refused-error';
import { MailServerAccounts } from './mail-server-accounts';
import { MailServerCertificateError } from './mail-server-certificate-error';
import { MailServerCheck } from './mail-server-check';
import { MailServerSettingsStore } from './mail-server-settings-store';

class ScriptedCheck extends MailServerCheck {
  public failure: Error | undefined = undefined;
  public readonly checked: Array<{ readonly settings: MailServerSettings; readonly password: string }> = [];

  public async check(settings: MailServerSettings, password: string): Promise<void> {
    this.checked.push({ settings, password });
    if (this.failure !== undefined) {
      throw this.failure;
    }
    await Promise.resolve();
  }
}

const plain: MailServerSettings = {
  imap: { host: 'mail.example.com', port: 143, security: ConnectionSecurity.None },
  smtp: { host: 'mail.example.com', port: 25, security: ConnectionSecurity.None },
  imapUsername: 'ada',
  smtpUsername: 'ada',
  allowsUnencrypted: false,
};

describe('MailServerAccounts', (): void => {
  let database: InProcessDatabase;
  let accounts: AccountStore;
  let passwords: AccountPasswordStore;
  let servers: MailServerSettingsStore;
  let check: ScriptedCheck;
  let connector: MailServerAccounts;
  let changes: number;

  beforeEach(async (): Promise<void> => {
    database = await createMailTestDatabase();
    accounts = new AccountStore(database);
    passwords = new AccountPasswordStore(new SecretStore(database, new MaskingEncryption()));
    servers = new MailServerSettingsStore(database);
    check = new ScriptedCheck();
    changes = 0;
    let next: number = 0;
    connector = new MailServerAccounts(
      accounts,
      passwords,
      servers,
      check,
      (): AccountId => asAccountId(`account-server-${String(++next)}`),
      (): number => 0,
      async (): Promise<void> => {
        changes++;
        await Promise.resolve();
      },
      createSilentLogger(),
    );
  });

  async function imapAccounts(): Promise<ReadonlyArray<ConnectedAccount>> {
    return (await accounts.list()).filter(
      (account: ConnectedAccount): boolean => account.provider === AccountProvider.Imap,
    );
  }

  it('connects with the servers it knows for the address, once they accept the password', async (): Promise<void> => {
    const result: SignInResult = await connector.connect({ email: 'ada@fastmail.com', password: 'app-password' });
    expect(result).toMatchObject({ outcome: SignInOutcome.Added, account: { provider: AccountProvider.Imap } });
    expect(check.checked[0]?.settings.imap).toEqual({
      host: 'imap.fastmail.com',
      port: 993,
      security: ConnectionSecurity.Tls,
    });
    const id: AccountId = asAccountId('account-server-1');
    await expect(passwords.read(id)).resolves.toBe('app-password');
    await expect(servers.read(id)).resolves.toMatchObject({ imap: { host: 'imap.fastmail.com' } });
    expect(changes).toBe(1);
  });

  it('keeps the password out of the database', async (): Promise<void> => {
    await connector.connect({ email: 'ada@fastmail.com', password: 'app-password-xyz' });
    const dump: string = JSON.stringify(await database.query('SELECT * FROM mail_servers', []));
    expect(dump).not.toContain('app-password-xyz');
  });

  it('refuses a server that isn’t encrypted, without trying the password on it', async (): Promise<void> => {
    const result: SignInResult = await connector.connect({
      email: 'ada@example.com',
      password: 'secret',
      settings: plain,
    });
    expect(result.outcome).toBe(SignInOutcome.Failed);
    expect(result.message).toContain('isn’t encrypted');
    expect(check.checked).toHaveLength(0);
  });

  it('connects to a server that isn’t encrypted once the user insists', async (): Promise<void> => {
    const result: SignInResult = await connector.connect({
      email: 'ada@example.com',
      password: 'secret',
      settings: { ...plain, allowsUnencrypted: true },
    });
    expect(result.outcome).toBe(SignInOutcome.Added);
  });

  it('keeps nothing when the server refuses the password', async (): Promise<void> => {
    check.failure = new ImapSignInRefusedError();
    const result: SignInResult = await connector.connect({ email: 'ada@example.com', password: 'wrong' });
    expect(result.outcome).toBe(SignInOutcome.Failed);
    expect(result.message).toContain('refused');
    expect(await imapAccounts()).toEqual([]);
    await expect(passwords.read(asAccountId('account-server-1'))).resolves.toBeUndefined();
  });

  it('says plainly when the certificate can’t be trusted', async (): Promise<void> => {
    check.failure = new MailServerCertificateError();
    const result: SignInResult = await connector.connect({ email: 'ada@example.com', password: 'secret' });
    expect(result.message).toContain('certificate');
    expect(await imapAccounts()).toEqual([]);
  });

  it('says when the server can’t be reached', async (): Promise<void> => {
    check.failure = new NetworkError('Couldn’t reach imap.example.com.', false);
    const result: SignInResult = await connector.connect({ email: 'ada@example.com', password: 'secret' });
    expect(result.message).toContain('Couldn’t reach imap.example.com.');
  });

  it('signs an account in again only with its own address', async (): Promise<void> => {
    await connector.connect({ email: 'ada@fastmail.com', password: 'one' });
    const id: AccountId = asAccountId('account-server-1');
    const other: SignInResult = await connector.connect({ email: 'eve@fastmail.com', password: 'two', accountId: id });
    expect(other.outcome).toBe(SignInOutcome.Failed);
    const again: SignInResult = await connector.connect({
      email: 'ada@fastmail.com',
      password: 'three',
      accountId: id,
    });
    expect(again.outcome).toBe(SignInOutcome.Reconnected);
    await expect(passwords.read(id)).resolves.toBe('three');
  });
});
