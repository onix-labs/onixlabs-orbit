import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { createServer as createHttpsServer, type Server as HttpsServer } from 'node:https';
import type { AddressInfo } from 'node:net';

import type { AccountId } from '@shared/accounts/account-id';
import type { CalDavServerSettings } from '@shared/calendar/caldav/caldav-server-settings';
import { afterEach, describe, expect, it } from 'vitest';

import { untrustedCertificate } from '../../../testing/untrusted-certificate';
import { CalendarNetworkError } from '../../http/calendar-network-error';
import { FetchHttpClient } from '../../http/fetch-http-client';
import type { HttpClient } from '../../http/http-client';
import type { HttpRequest } from '../../http/http-request';
import type { HttpResponse } from '../../http/http-response';
import { IdSource } from '../../support/id-source';
import { FakeAccountDirectory } from '../../testing/fake-account-directory';
import { ScriptedHttpClient } from '../../testing/scripted-http-client';
import { CalDavCalendarProvider } from './caldav-calendar-provider';
import { calDavServerOf } from './caldav-server-of';
import { CalDavUntrustedAddressError } from './caldav-untrusted-address-error';

type Handler = (request: IncomingMessage, response: ServerResponse) => void;

function providerOver(http: HttpClient): CalDavCalendarProvider {
  return new CalDavCalendarProvider(
    http,
    new FakeAccountDirectory([], new Map<AccountId, string>()),
    new IdSource(),
    (): string => 'UTC',
  );
}

function settingsFor(url: string): CalDavServerSettings {
  return { url, username: 'ada', allowsUnencrypted: url.startsWith('http:'), trustedOrigins: [] };
}

function portOf(server: Server | HttpsServer): number {
  const address: AddressInfo | string | null = server.address();
  if (address === null || typeof address === 'string') {
    throw new Error('The server has no port.');
  }
  return address.port;
}

async function listen(server: Server | HttpsServer): Promise<number> {
  await new Promise<void>((resolve: () => void): void => {
    server.listen(0, '127.0.0.1', resolve);
  });
  return portOf(server);
}

describe('A hostile CalDAV server', (): void => {
  const servers: Array<Server | HttpsServer> = [];

  afterEach(async (): Promise<void> => {
    await Promise.all(
      servers.splice(0).map(
        async (server: Server | HttpsServer): Promise<void> =>
          new Promise<void>((resolve: () => void): void => {
            server.closeAllConnections();
            server.close((): void => {
              resolve();
            });
          }),
      ),
    );
  });

  async function plainServer(handler: Handler): Promise<string> {
    const server: Server = createServer(handler);
    servers.push(server);
    return `http://127.0.0.1:${String(await listen(server))}/`;
  }

  it('is not sent the password when its certificate is not for it', async (): Promise<void> => {
    let requests: number = 0;
    const server: HttpsServer = createHttpsServer(
      untrustedCertificate,
      (_request: IncomingMessage, response: ServerResponse): void => {
        requests++;
        response.writeHead(207);
        response.end();
      },
    );
    servers.push(server);
    const url: string = `https://127.0.0.1:${String(await listen(server))}/`;

    const listing: Promise<unknown> = providerOver(new FetchHttpClient()).listCalendarsWith(
      calDavServerOf(settingsFor(url)),
      'ada',
      'secret',
    );

    await expect(listing).rejects.toBeInstanceOf(CalendarNetworkError);
    await expect(listing).rejects.toThrow(/certificate/);
    expect(requests).toBe(0);
  });

  it('cannot make Orbit read an answer larger than it accepts, sent without a length', async (): Promise<void> => {
    let written: number = 0;
    const url: string = await plainServer((request: IncomingMessage, response: ServerResponse): void => {
      request.resume();
      response.writeHead(207, { 'Content-Type': 'application/xml' });
      const chunk: string = `<!--${'x'.repeat(16_000)}-->`;
      const pump: () => void = (): void => {
        while (written < 50_000_000 && !response.destroyed) {
          written += chunk.length;
          if (!response.write(chunk)) {
            response.once('drain', pump);
            return;
          }
        }
        response.end();
      };
      pump();
    });

    const listing: Promise<unknown> = providerOver(new FetchHttpClient(200_000)).listCalendarsWith(
      calDavServerOf(settingsFor(url)),
      'ada',
      'secret',
    );

    await expect(listing).rejects.toThrow(/more than Orbit accepts/);
    expect(written).toBeLessThan(50_000_000);
  });

  it('cannot make Orbit read an answer whose length is larger than it accepts', async (): Promise<void> => {
    const url: string = await plainServer((request: IncomingMessage, response: ServerResponse): void => {
      request.resume();
      response.writeHead(207, { 'Content-Type': 'application/xml', 'Content-Length': '900000000' });
      response.write('<multistatus xmlns="DAV:">');
    });

    await expect(
      providerOver(new FetchHttpClient(200_000)).listCalendarsWith(calDavServerOf(settingsFor(url)), 'ada', 'secret'),
    ).rejects.toThrow(/more than Orbit accepts/);
  });

  it('cannot redirect the password to an internal address', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient((request: HttpRequest): HttpResponse => {
      if (new URL(request.url).host === 'cal.example.com') {
        return { status: 302, headers: { location: 'http://169.254.169.254/latest/meta-data/' }, body: '' };
      }
      return { status: 200, headers: {}, body: 'credentials' };
    });

    const listing: Promise<unknown> = providerOver(http).listCalendarsWith(
      calDavServerOf(settingsFor('https://cal.example.com/')),
      'ada',
      'secret',
    );

    await expect(listing).rejects.toBeInstanceOf(CalDavUntrustedAddressError);
    expect(http.requests.map((request: HttpRequest): string => new URL(request.url).host)).toEqual(['cal.example.com']);
  });

  it('cannot redirect the password to another host, even over HTTPS, until the user confirms it', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient((): HttpResponse => ({
      status: 301,
      headers: { location: 'https://10.0.0.5/dav/' },
      body: '',
    }));

    await expect(
      providerOver(http).listCalendarsWith(calDavServerOf(settingsFor('https://cal.example.com/')), 'ada', 'secret'),
    ).rejects.toMatchObject({ origin: 'https://10.0.0.5' });
    expect(
      http.requests.every((request: HttpRequest): boolean => request.url.startsWith('https://cal.example.com/')),
    ).toBe(true);
  });
});
