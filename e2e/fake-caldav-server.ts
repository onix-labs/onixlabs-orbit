import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

function multistatus(responses: string): string {
  return `<?xml version="1.0" encoding="utf-8"?><d:multistatus xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav" xmlns:cs="http://calendarserver.org/ns/" xmlns:ic="http://apple.com/ns/ical/">${responses}</d:multistatus>`;
}

function found(href: string, properties: string): string {
  return `<d:response><d:href>${href}</d:href><d:propstat><d:prop>${properties}</d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response>`;
}

function compact(instant: Date): string {
  return instant
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
}

/**
 * A stand-in CalDAV server for the end-to-end tests, as iCloud or as any other calendar server:
 * one account with one calendar, "Family", holding one event tomorrow. It answers only the right
 * password, and records whether any request came without it, and what Orbit wrote back.
 */
export class FakeCalDavServer {
  /** The requests that came without the right password. */
  public refused: number = 0;
  /** The calendar objects Orbit wrote (PUT), oldest first. */
  public readonly written: Array<string> = [];

  private constructor(
    private readonly server: Server,
    public readonly url: string,
  ) {}

  public static async start(email: string, password: string, eventTitle: string): Promise<FakeCalDavServer> {
    const expected: string = `Basic ${Buffer.from(`${email}:${password}`, 'utf8').toString('base64')}`;
    const start: Date = new Date(Date.now() + 86_400_000);
    start.setUTCHours(12, 0, 0, 0);
    const end: Date = new Date(start.getTime() + 3_600_000);
    const event: string = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Orbit tests//EN',
      'BEGIN:VEVENT',
      'UID:family-dinner@e2e.example',
      `DTSTAMP:${compact(new Date())}`,
      `DTSTART:${compact(start)}`,
      `DTEND:${compact(end)}`,
      `SUMMARY:${eventTitle}`,
      'END:VEVENT',
      'END:VCALENDAR',
      '',
    ].join('\r\n');
    let fake: FakeCalDavServer | undefined;
    const server: Server = createServer((request: IncomingMessage, response: ServerResponse): void => {
      const chunks: Array<Buffer> = [];
      request.on('data', (chunk: Buffer): void => {
        chunks.push(chunk);
      });
      request.on('end', (): void => {
        if (request.headers.authorization !== expected) {
          if (fake !== undefined) {
            fake.refused++;
          }
          response.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Fake iCloud"' });
          response.end();
          return;
        }
        const path: string = new URL(request.url ?? '/', 'http://localhost').pathname;
        let body: string | undefined;
        if (request.method === 'PUT' && path.startsWith('/1234/calendars/family/')) {
          fake?.written.push(Buffer.concat(chunks).toString('utf8'));
          response.writeHead(204, { ETag: `"w${String(fake?.written.length ?? 0)}"` });
          response.end();
          return;
        }
        if (request.method === 'PROPFIND' && path === '/') {
          body = multistatus(
            found('/', '<d:current-user-principal><d:href>/1234/principal/</d:href></d:current-user-principal>'),
          );
        } else if (request.method === 'PROPFIND' && path === '/1234/principal/') {
          body = multistatus(
            found(
              '/1234/principal/',
              '<c:calendar-home-set><d:href>/1234/calendars/</d:href></c:calendar-home-set><d:displayname>Ada Lovelace</d:displayname>',
            ),
          );
        } else if (request.method === 'PROPFIND' && path === '/1234/calendars/') {
          body = multistatus(
            found('/1234/calendars/', '<d:resourcetype><d:collection/></d:resourcetype>') +
              found(
                '/1234/calendars/family/',
                '<d:resourcetype><d:collection/><c:calendar/></d:resourcetype><d:displayname>Family</d:displayname><cs:getctag>ctag-1</cs:getctag><ic:calendar-color>#FF2968FF</ic:calendar-color><c:supported-calendar-component-set><c:comp name="VEVENT"/></c:supported-calendar-component-set><d:current-user-privilege-set><d:privilege><d:write/></d:privilege></d:current-user-privilege-set>',
              ),
          );
        } else if (request.method === 'PROPFIND' && path === '/1234/calendars/family/') {
          body = multistatus(found('/1234/calendars/family/', '<cs:getctag>ctag-1</cs:getctag>'));
        } else if (request.method === 'REPORT' && path === '/1234/calendars/family/') {
          const data: string = event.replace(/&/g, '&amp;').replace(/</g, '&lt;');
          body = multistatus(
            found(
              '/1234/calendars/family/dinner.ics',
              `<d:getetag>"e1"</d:getetag><c:calendar-data>${data}</c:calendar-data>`,
            ),
          );
        }
        if (body === undefined) {
          response.writeHead(404);
          response.end();
          return;
        }
        response.writeHead(207, { 'Content-Type': 'application/xml; charset=utf-8' });
        response.end(body);
      });
    });
    await new Promise<void>((resolve: () => void): void => {
      server.listen(0, '127.0.0.1', resolve);
    });
    const address: AddressInfo | string | null = server.address();
    if (address === null || typeof address === 'string') {
      throw new Error('The fake CalDAV server has no port.');
    }
    fake = new FakeCalDavServer(server, `http://127.0.0.1:${String(address.port)}/`);
    return fake;
  }

  public async stop(): Promise<void> {
    await new Promise<void>((resolve: () => void): void => {
      this.server.close((): void => {
        resolve();
      });
    });
  }
}
