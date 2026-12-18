import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { createServer as createSecureServer } from 'node:https';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';

// A page that reports unread items the three ways sites do: in its title, with an app badge, and
// with a notification; and has a link that opens in a new window, as a shared document's does.
const page: string = `<!doctype html>
<html>
  <head><title>(3) Test chat</title></head>
  <body>
    <h1>Test chat</h1>
    <a id="shared" href="/shared" target="_blank">A shared document</a>
    <script>
      navigator.setAppBadge(5);
      new Notification('Ada', { body: 'Lunch?' });
    </script>
  </body>
</html>`;

// A page whose favicon is small, and whose manifest offers a large icon.
const iconPage: string = `<!doctype html>
<html>
  <head>
    <title>Test icons</title>
    <link rel="icon" href="/favicon.png" sizes="16x16" type="image/png">
    <link rel="manifest" href="/manifest.webmanifest">
  </head>
  <body><h1>Test icons</h1></body>
</html>`;

const manifest: string = JSON.stringify({
  name: 'Test icons',
  icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
});

function chunk(type: string, data: Buffer): Buffer {
  const length: Buffer = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body: Buffer = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const check: Buffer = Buffer.alloc(4);
  check.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, check]);
}

/** A square PNG of one colour, `edge` pixels wide. */
function squarePng(edge: number): Buffer {
  const header: Buffer = Buffer.alloc(13);
  header.writeUInt32BE(edge, 0);
  header.writeUInt32BE(edge, 4);
  header.writeUInt8(8, 8); // 8 bits per channel
  header.writeUInt8(2, 9); // RGB
  const row: Buffer = Buffer.concat([Buffer.from([0]), Buffer.alloc(edge * 3, 0x40)]);
  const pixels: Buffer = Buffer.concat(Array.from({ length: edge }, (): Buffer => row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(pixels)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function answerChat(_request: IncomingMessage, response: ServerResponse): void {
  response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  response.end(page);
}

function answerIcons(request: IncomingMessage, response: ServerResponse): void {
  switch (request.url) {
    case '/':
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      response.end(iconPage);
      return;
    case '/manifest.webmanifest':
      response.writeHead(200, { 'Content-Type': 'application/manifest+json' });
      response.end(manifest);
      return;
    case '/favicon.png':
      response.writeHead(200, { 'Content-Type': 'image/png' });
      response.end(squarePng(16));
      return;
    case '/icon-192.png':
      response.writeHead(200, { 'Content-Type': 'image/png' });
      response.end(squarePng(192));
      return;
    default:
      response.writeHead(404);
      response.end();
  }
}

/**
 * A small local website for the dock's end-to-end tests, so they need no network.
 */
export class TestSite {
  private constructor(
    private readonly server: Server,
    public readonly url: string,
  ) {}

  public static async start(): Promise<TestSite> {
    return TestSite.listen(createServer(answerChat), 'http');
  }

  /**
   * A site over HTTPS, as Orbit fetches icons only from there, with a small favicon and a manifest
   * that offers a 192-pixel icon. Its certificate is made with `openssl` for this run, so Orbit must
   * be started with `--ignore-certificate-errors`.
   */
  public static async startWithIcons(): Promise<TestSite> {
    const folder: string = await mkdtemp(join(tmpdir(), 'orbit-dock-site-'));
    const key: string = join(folder, 'key.pem');
    const certificate: string = join(folder, 'certificate.pem');
    execFileSync(
      'openssl',
      [
        'req',
        '-x509',
        '-newkey',
        'rsa:2048',
        '-nodes',
        '-subj',
        '/CN=orbit-dock-test-site',
        '-days',
        '2',
        '-keyout',
        key,
        '-out',
        certificate,
      ],
      { stdio: 'ignore' },
    );
    const server: Server = createSecureServer(
      { key: await readFile(key), cert: await readFile(certificate) },
      answerIcons,
    );
    await rm(folder, { recursive: true, force: true });
    return TestSite.listen(server, 'https');
  }

  private static async listen(server: Server, scheme: string): Promise<TestSite> {
    await new Promise<void>((resolve: () => void): void => {
      server.listen(0, '127.0.0.1', resolve);
    });
    const address: AddressInfo | string | null = server.address();
    if (address === null || typeof address === 'string') {
      throw new Error('The test site has no port.');
    }
    return new TestSite(server, `${scheme}://127.0.0.1:${String(address.port)}/`);
  }

  public async stop(): Promise<void> {
    this.server.closeAllConnections();
    await new Promise<void>((resolve: () => void): void => {
      this.server.close((): void => {
        resolve();
      });
    });
  }
}
