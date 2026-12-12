import type { AccountId } from '@shared/accounts/account-id';
import { AccountCapability } from '@shared/accounts/account-capability';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { ConnectCalDavResult } from '@shared/accounts/connect-caldav-result';
import { SignInOutcome } from '@shared/accounts/sign-in-outcome';
import { beforeEach, describe, expect, it } from 'vitest';

import type { HttpRequest } from '../../calendar/http/http-request';
import type { HttpResponse } from '../../calendar/http/http-response';
import { CalDavCalendarProvider } from '../../calendar/providers/caldav/caldav-calendar-provider';
import { IdSource } from '../../calendar/support/id-source';
import { FakeAccountDirectory } from '../../calendar/testing/fake-account-directory';
import { ScriptedHttpClient } from '../../calendar/testing/scripted-http-client';
import { SecretStore } from '../../secrets/secret-store';
import type { InProcessDatabase } from '../../storage/in-process-database';
import { asAccountId } from '../../testing/as-account-id';
import { createMailTestDatabase } from '../../testing/create-mail-test-database';
import { createSilentLogger } from '../../testing/create-silent-logger';
import { MaskingEncryption } from '../../testing/masking-encryption';
import { AccountPasswordStore } from '../account-password-store';
import { AccountStore } from '../account-store';
import { CalDavAccounts } from './caldav-accounts';
import { CalDavAddressFinder } from './caldav-address-finder';
import { CalDavServerSettingsStore } from './caldav-server-settings-store';
import { LiveCalDavServerCheck } from './live-caldav-server-check';
import type { ServiceRecord } from './service-record';
import { ServiceRecordLookup } from './service-record-lookup';

const password: string = 'app-password';
const authorization: string = `Basic ${Buffer.from(`ada@example.com:${password}`, 'utf8').toString('base64')}`;

class NoRecords extends ServiceRecordLookup {
  public async serviceRecords(): Promise<ReadonlyArray<ServiceRecord>> {
    return Promise.resolve([]);
  }

  public async textRecords(): Promise<ReadonlyArray<string>> {
    return Promise.resolve([]);
  }
}

function multistatus(responses: string): HttpResponse {
  return {
    status: 207,
    headers: {},
    body: `<?xml version="1.0"?><multistatus xmlns="DAV:" xmlns:C="urn:ietf:params:xml:ns:caldav">${responses}</multistatus>`,
  };
}

function found(href: string, properties: string): string {
  return `<response><href>${href}</href><propstat><prop>${properties}</prop><status>HTTP/1.1 200 OK</status></propstat></response>`;
}

/** A CalDAV server on any host: the principal, its calendar home, and one calendar. */
function calendarServer(request: HttpRequest): HttpResponse {
  if (request.headers['Authorization'] !== authorization) {
    return { status: 401, headers: {}, body: '' };
  }
  const path: string = new URL(request.url).pathname;
  if (path === '/' || path === '/dav/') {
    return multistatus(
      found(path, '<current-user-principal><href>/dav/principals/ada/</href></current-user-principal>'),
    );
  }
  if (path === '/dav/principals/ada/') {
    return multistatus(found(path, '<C:calendar-home-set><href>/dav/calendars/ada/</href></C:calendar-home-set>'));
  }
  if (path === '/dav/calendars/ada/') {
    return multistatus(
      found(path, '<resourcetype><collection/></resourcetype>') +
        found(
          '/dav/calendars/ada/home/',
          '<resourcetype><collection/><C:calendar/></resourcetype><displayname>Home</displayname>',
        ),
    );
  }
  return { status: 404, headers: {}, body: '' };
}

describe('CalDavAccounts', (): void => {
  let database: InProcessDatabase;
  let accounts: AccountStore;
  let passwords: AccountPasswordStore;
  let servers: CalDavServerSettingsStore;
  let changes: number;

  beforeEach(async (): Promise<void> => {
    database = await createMailTestDatabase();
    accounts = new AccountStore(database);
    passwords = new AccountPasswordStore(new SecretStore(database, new MaskingEncryption()));
    servers = new CalDavServerSettingsStore(database);
    changes = 0;
  });

  function connectorOver(answer: (request: HttpRequest) => HttpResponse): {
    readonly connector: CalDavAccounts;
    readonly http: ScriptedHttpClient;
  } {
    const http: ScriptedHttpClient = new ScriptedHttpClient(answer);
    let next: number = 0;
    const connector: CalDavAccounts = new CalDavAccounts(
      accounts,
      passwords,
      servers,
      new CalDavAddressFinder(new NoRecords()),
      new LiveCalDavServerCheck(
        new CalDavCalendarProvider(
          http,
          new FakeAccountDirectory([], new Map<AccountId, string>()),
          new IdSource(),
          (): string => 'UTC',
        ),
      ),
      (): AccountId => asAccountId(`account-caldav-${String(++next)}`),
      (): number => 0,
      async (): Promise<void> => {
        changes++;
        await Promise.resolve();
      },
      createSilentLogger(),
    );
    return { connector, http };
  }

  it('adds a calendar-only account once its server finds the calendars, keeping the password locked away', async (): Promise<void> => {
    const { connector } = connectorOver(calendarServer);

    const result: ConnectCalDavResult = await connector.connect({
      email: 'ada@example.com',
      password,
      serverUrl: 'cal.example.com/dav/',
      allowsUnencrypted: false,
    });

    expect(result).toMatchObject({
      outcome: SignInOutcome.Added,
      account: { provider: AccountProvider.CalDav, capabilities: [AccountCapability.Calendar] },
    });
    const id: AccountId = asAccountId('account-caldav-1');
    expect(await passwords.read(id)).toBe(password);
    expect(await servers.read(id)).toEqual({
      url: 'https://cal.example.com/dav/',
      username: 'ada@example.com',
      allowsUnencrypted: false,
      trustedOrigins: [],
    });
    expect(changes).toBe(1);
  });

  it('finds the server from the email address when none is given', async (): Promise<void> => {
    const { connector, http } = connectorOver(calendarServer);

    const result: ConnectCalDavResult = await connector.connect({
      email: 'ada@example.com',
      password,
      allowsUnencrypted: false,
    });

    expect(result.outcome).toBe(SignInOutcome.Added);
    expect(http.requests[0]?.url).toBe('https://example.com/');
  });

  it('keeps nothing when the server refuses the password', async (): Promise<void> => {
    const { connector } = connectorOver((): HttpResponse => ({ status: 401, headers: {}, body: '' }));

    const result: ConnectCalDavResult = await connector.connect({
      email: 'ada@example.com',
      password,
      serverUrl: 'https://cal.example.com/',
      allowsUnencrypted: false,
    });

    expect(result.outcome).toBe(SignInOutcome.Failed);
    expect(result.message).toContain('refused');
    expect(await accounts.findByEmail(AccountProvider.CalDav, 'ada@example.com')).toBeUndefined();
    expect(await servers.read(asAccountId('account-caldav-1'))).toBeUndefined();
  });

  it('refuses a server without encryption unless the user insists', async (): Promise<void> => {
    const { connector, http } = connectorOver(calendarServer);

    const refused: ConnectCalDavResult = await connector.connect({
      email: 'ada@example.com',
      password,
      serverUrl: 'http://nas.local/dav/',
      allowsUnencrypted: false,
    });
    expect(refused.outcome).toBe(SignInOutcome.Failed);
    expect(refused.message).toContain('isn’t encrypted');
    expect(http.requests).toHaveLength(0);

    const insisted: ConnectCalDavResult = await connector.connect({
      email: 'ada@example.com',
      password,
      serverUrl: 'http://nas.local/dav/',
      allowsUnencrypted: true,
    });
    expect(insisted.outcome).toBe(SignInOutcome.Added);
  });

  it('asks before following the server to another host, and follows once the user confirms', async (): Promise<void> => {
    const { connector, http } = connectorOver((request: HttpRequest): HttpResponse => {
      if (new URL(request.url).host === 'example.com') {
        return { status: 301, headers: { location: 'https://caldav.provider.example/dav/' }, body: '' };
      }
      return calendarServer(request);
    });

    const asked: ConnectCalDavResult = await connector.connect({
      email: 'ada@example.com',
      password,
      serverUrl: 'https://example.com/',
      allowsUnencrypted: false,
    });
    expect(asked).toMatchObject({ outcome: SignInOutcome.Failed, redirectedTo: 'https://caldav.provider.example' });
    expect(http.requests.every((request: HttpRequest): boolean => new URL(request.url).host === 'example.com')).toBe(
      true,
    );

    const confirmed: ConnectCalDavResult = await connector.connect({
      email: 'ada@example.com',
      password,
      serverUrl: 'https://example.com/',
      allowsUnencrypted: false,
      trustedOrigin: 'https://caldav.provider.example',
    });
    expect(confirmed.outcome).toBe(SignInOutcome.Added);
    expect((await servers.read(asAccountId('account-caldav-1')))?.trustedOrigins).toEqual([
      'https://caldav.provider.example',
    ]);
  });

  it('never offers to follow a public server to an internal address', async (): Promise<void> => {
    const { connector, http } = connectorOver((): HttpResponse => ({
      status: 302,
      headers: { location: 'https://169.254.169.254/latest/meta-data/' },
      body: '',
    }));

    const result: ConnectCalDavResult = await connector.connect({
      email: 'ada@example.com',
      password,
      serverUrl: 'https://cal.example.com/',
      allowsUnencrypted: false,
    });

    expect(result.outcome).toBe(SignInOutcome.Failed);
    expect(result.redirectedTo).toBeUndefined();
    expect(result.message).toContain('private network');
    expect(http.requests.some((request: HttpRequest): boolean => request.url.includes('169.254'))).toBe(false);
  });

  it('says what is wrong with an address that is not one', async (): Promise<void> => {
    const { connector } = connectorOver(calendarServer);

    const result: ConnectCalDavResult = await connector.connect({
      email: 'ada@example.com',
      password,
      serverUrl: 'ftp://cal.example.com/',
      allowsUnencrypted: false,
    });

    expect(result.outcome).toBe(SignInOutcome.Failed);
    expect(result.message).toContain('isn’t a server address');
  });

  it('signs in again with the server it was added with', async (): Promise<void> => {
    const { connector, http } = connectorOver(calendarServer);
    await connector.connect({
      email: 'ada@example.com',
      password,
      serverUrl: 'https://cal.example.com/dav/',
      allowsUnencrypted: false,
    });
    const sent: number = http.requests.length;

    const result: ConnectCalDavResult = await connector.connect({
      email: 'ada@example.com',
      password,
      allowsUnencrypted: false,
      accountId: asAccountId('account-caldav-1'),
    });

    expect(result.outcome).toBe(SignInOutcome.Reconnected);
    expect(http.requests[sent]?.url).toBe('https://cal.example.com/dav/');
  });
});
