import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

// A page that reports unread items the three ways sites do: in its title, with an app badge, and
// with a notification.
const page: string = `<!doctype html>
<html>
  <head><title>(3) Test chat</title></head>
  <body>
    <h1>Test chat</h1>
    <script>
      navigator.setAppBadge(5);
      new Notification('Ada', { body: 'Lunch?' });
    </script>
  </body>
</html>`;

/**
 * A small local website for the dock's end-to-end tests, so they need no network.
 */
export class TestSite {
  private constructor(
    private readonly server: Server,
    public readonly url: string,
  ) {}

  public static async start(): Promise<TestSite> {
    const server: Server = createServer((_request: IncomingMessage, response: ServerResponse): void => {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      response.end(page);
    });
    await new Promise<void>((resolve: () => void): void => {
      server.listen(0, '127.0.0.1', resolve);
    });
    const address: AddressInfo | string | null = server.address();
    if (address === null || typeof address === 'string') {
      throw new Error('The test site has no port.');
    }
    return new TestSite(server, `http://127.0.0.1:${String(address.port)}/`);
  }

  public async stop(): Promise<void> {
    await new Promise<void>((resolve: () => void): void => {
      this.server.close((): void => {
        resolve();
      });
    });
  }
}
