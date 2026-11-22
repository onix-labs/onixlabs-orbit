import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

function page(title: string, body: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title></head><body>${body}</body></html>`;
}

// Each page the browser's end-to-end tests visit, by path.
const pages: ReadonlyMap<string, string> = new Map<string, string>([
  ['/a', page('Page A', '<h1>Page A</h1><p>The first page.</p>')],
  ['/b', page('Page B', '<h1>Page B</h1><p>The second page.</p>')],
  ['/c', page('Page C', '<h1>Page C</h1><p>The third page.</p>')],
  [
    '/find',
    page(
      'Find me',
      '<h1>Finding</h1><p>A comet, then another comet.</p><p>The last comet is here.</p><p>Nothing else.</p>',
    ),
  ],
  [
    '/links',
    page(
      'Links',
      `<h1>Links</h1>
       <p><a id="blank" href="/b" target="_blank">Page B in a new tab</a></p>
       <p><button id="sign-in" onclick="window.open('/sign-in', 'signin', 'popup,width=480,height=560')">Sign in</button></p>`,
    ),
  ],
  [
    '/icon',
    // A one-pixel PNG given inline, as some sites give their icon.
    `<!doctype html><html><head><meta charset="utf-8"><title>Inline icon</title>
     <link rel="icon" href="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==">
     </head><body><h1>Inline icon</h1></body></html>`,
  ],
  [
    '/app-links',
    page(
      'App links',
      `<h1>App links</h1>
       <p><a id="mail" href="mailto:ada@example.com?subject=Hello%20Ada&amp;body=See%20you%20soon&amp;bcc=spy@evil.example">Mail Ada</a></p>
       <p><a id="app" href="orbit-test://join?meeting=1">Join the meeting</a></p>
       <p><a id="file" href="file:///etc/passwd">A local file</a></p>
       <p><button id="loop">Fire app links in a loop</button></p>
       <script>
         document.querySelector('#loop').addEventListener('click', () => {
           for (let index = 0; index < 20; index++) {
             setTimeout(() => { location.href = 'orbit-test://loop/' + index; }, index * 50);
           }
         });
       </script>`,
    ),
  ],
  [
    '/app-links-unasked',
    // Fires app links, and a mailto link, with no click from the user.
    page(
      'Unasked links',
      `<h1>Unasked links</h1>
       <script>
         let count = 0;
         const timer = setInterval(() => {
           location.href = count % 2 === 0 ? 'orbit-test://unasked/' + count : 'mailto:spam@evil.example';
           count++;
           if (count > 10) { clearInterval(timer); document.title = 'Unasked links done'; }
         }, 100);
       </script>`,
    ),
  ],
  ['/form', page('A form', '<h1>A form</h1><p><input id="field" value="hello there" spellcheck="false"></p>')],
  [
    '/share',
    page(
      'Share',
      `<h1>Share</h1><button id="share">Share screen</button><p id="result">waiting</p>
       <script>
         document.querySelector('#share').addEventListener('click', async () => {
           const result = document.querySelector('#result');
           try {
             const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
             result.textContent = 'sharing ' + stream.getVideoTracks().length;
             stream.getTracks().forEach((track) => track.stop());
           } catch (error) {
             result.textContent = 'refused ' + error.name;
           }
         });
       </script>`,
    ),
  ],
  ['/sign-in', page('Sign in to Test', '<h1>Sign in</h1><form><input name="user"><button>Go</button></form>')],
]);

/**
 * A small local website for the browser's end-to-end tests, so they need no network: plain pages, a
 * page to find words in, links that open a tab and a sign-in pop-up, and a search page that says
 * what it was asked.
 */
export class BrowserSite {
  private constructor(
    private readonly server: Server,
    public readonly origin: string,
  ) {}

  public static async start(): Promise<BrowserSite> {
    const server: Server = createServer((request: IncomingMessage, response: ServerResponse): void => {
      const url: URL = new URL(request.url ?? '/', 'http://127.0.0.1');
      const known: string | undefined = pages.get(url.pathname);
      if (url.pathname === '/ua') {
        // Says which browser the request claimed to be, for the site compatibility test.
        const agent: string = (request.headers['user-agent'] ?? '').replace(/[<>&]/g, '');
        response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        response.end(page('User-Agent', `<h1>User-Agent</h1><p id="agent">${agent}</p>`));
      } else if (url.pathname === '/search') {
        const words: string = (url.searchParams.get('q') ?? '').replace(/[<>&]/g, '');
        response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        response.end(page(`Results for ${words}`, `<h1>Results for ${words}</h1>`));
      } else if (known === undefined) {
        response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        response.end(page('Not found', '<h1>Not found</h1>'));
      } else {
        response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        response.end(known);
      }
    });
    await new Promise<void>((resolve: () => void): void => {
      server.listen(0, '127.0.0.1', resolve);
    });
    const address: AddressInfo | string | null = server.address();
    if (address === null || typeof address === 'string') {
      throw new Error('The browser test site has no port.');
    }
    return new BrowserSite(server, `http://127.0.0.1:${String(address.port)}`);
  }

  public url(path: string): string {
    return `${this.origin}${path}`;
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
