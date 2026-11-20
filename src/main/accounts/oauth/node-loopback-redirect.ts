import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

import { LoopbackHost } from './loopback-host';
import { LoopbackRedirect } from './loopback-redirect';
import { SignInCancelledError } from './sign-in-cancelled-error';

const page: string = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Orbit</title>
<style>body{font:16px system-ui,sans-serif;display:grid;place-items:center;height:90vh;color:#343a40}</style></head>
<body><main><h1>Back to Orbit</h1><p>Orbit has your sign-in. You can close this tab.</p></main></body></html>`;

function addressOf(server: Server): AddressInfo {
  const address: AddressInfo | string | null = server.address();
  if (address === null || typeof address === 'string') {
    throw new Error('The loopback server has no port.');
  }
  return address;
}

async function listen(server: Server, port: number, host: string): Promise<void> {
  await new Promise<void>((resolve: () => void, reject: (error: Error) => void): void => {
    server.once('error', reject);
    server.listen(port, host, (): void => {
      server.off('error', reject);
      resolve();
    });
  });
}

/**
 * {@link LoopbackRedirect} over Node's HTTP server. Listens only on the loopback interface (never
 * on the network), answers one sign-in and ignores everything else (such as the favicon).
 */
export class NodeLoopbackRedirect extends LoopbackRedirect {
  private readonly servers: Array<Server> = [];
  private port: number = 0;
  private received: URLSearchParams | undefined = undefined;
  private waiting: ((parameters: URLSearchParams) => void) | undefined = undefined;

  public constructor(private readonly host: LoopbackHost) {
    super();
  }

  public get redirectUri(): string {
    return `http://${this.host}:${String(this.port)}`;
  }

  public async listen(): Promise<void> {
    const ipv4: Server = this.createServer();
    await listen(ipv4, 0, '127.0.0.1');
    this.servers.push(ipv4);
    this.port = addressOf(ipv4).port;
    // A browser may try `localhost` over IPv6 first, so listen there too where the computer allows.
    if (this.host === LoopbackHost.Localhost) {
      const ipv6: Server = this.createServer();
      try {
        await listen(ipv6, this.port, '::1');
        this.servers.push(ipv6);
      } catch {
        ipv6.close();
      }
    }
  }

  public async waitForCallback(signal: AbortSignal): Promise<URLSearchParams> {
    if (this.received !== undefined) {
      return this.received;
    }
    return new Promise<URLSearchParams>(
      (resolve: (parameters: URLSearchParams) => void, reject: (error: Error) => void): void => {
        if (signal.aborted) {
          reject(new SignInCancelledError());
          return;
        }
        const onAbort: () => void = (): void => {
          this.waiting = undefined;
          reject(new SignInCancelledError());
        };
        signal.addEventListener('abort', onAbort, { once: true });
        this.waiting = (parameters: URLSearchParams): void => {
          signal.removeEventListener('abort', onAbort);
          resolve(parameters);
        };
      },
    );
  }

  public async close(): Promise<void> {
    await Promise.all(
      this.servers.map(
        async (server: Server): Promise<void> =>
          new Promise<void>((resolve: () => void): void => {
            server.closeAllConnections();
            server.close((): void => {
              resolve();
            });
          }),
      ),
    );
    this.servers.length = 0;
  }

  private createServer(): Server {
    return createServer((request: IncomingMessage, response: ServerResponse): void => {
      this.handle(request, response);
    });
  }

  private handle(request: IncomingMessage, response: ServerResponse): void {
    const url: URL = new URL(request.url ?? '/', 'http://127.0.0.1');
    const isCallback: boolean =
      request.method === 'GET' &&
      url.pathname === '/' &&
      (url.searchParams.has('code') || url.searchParams.has('error'));
    if (!isCallback || this.received !== undefined) {
      response.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
      return;
    }
    this.received = url.searchParams;
    response
      .writeHead(200, {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
        'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'",
        'referrer-policy': 'no-referrer',
      })
      .end(page);
    this.waiting?.(url.searchParams);
  }
}
