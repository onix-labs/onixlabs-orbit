import { describe, expect, it } from 'vitest';

import { LocalFileAccess } from './local-file-access';
import type { LocalFileReader } from './local-file-reader';
import { LocalFileServer } from './local-file-server';

// A disk with a page, a picture beside it, a folder, and a link beside it to a file elsewhere.
class FakeReader implements LocalFileReader {
  public readonly read: (path: string) => Promise<Response> = async (path: string): Promise<Response> =>
    Promise.resolve(new Response(`contents of ${path}`));
  private readonly links: ReadonlyMap<string, string> = new Map<string, string>([
    ['/site/escape.txt', '/home/ada/secret.txt'],
  ]);
  private readonly files: ReadonlySet<string> = new Set<string>([
    '/site/index.html',
    '/site/picture.png',
    '/home/ada/secret.txt',
  ]);

  public async realPath(path: string): Promise<string | undefined> {
    const real: string = this.links.get(path) ?? path;
    return Promise.resolve(this.files.has(real) || real === '/site/folder' ? real : undefined);
  }

  public async isFile(path: string): Promise<boolean> {
    return Promise.resolve(this.files.has(path));
  }
}

async function fetchFrom(server: LocalFileServer, url: string): Promise<Response> {
  return server.serve(new Request(url));
}

describe('LocalFileServer', (): void => {
  const access: LocalFileAccess = new LocalFileAccess();
  access.grant('file:///site/index.html');
  const server: LocalFileServer = new LocalFileServer(access, new FakeReader());

  it('serves the page opened and the files beside it', async (): Promise<void> => {
    expect(await (await fetchFrom(server, 'file:///site/index.html')).text()).toBe('contents of /site/index.html');
    expect((await fetchFrom(server, 'file:///site/picture.png')).status).toBe(200);
  });

  it('forbids the page to fetch anything, so it can show the files beside it but not read them', async (): Promise<void> => {
    const policy: string =
      (await fetchFrom(server, 'file:///site/index.html')).headers.get('Content-Security-Policy') ?? '';
    expect(policy).toContain("connect-src 'none'");
    expect(policy).toContain('img-src file:');
  });

  it('refuses files it wasn’t given, and a link beside the page to one', async (): Promise<void> => {
    expect((await fetchFrom(server, 'file:///home/ada/secret.txt')).status).toBe(403);
    expect((await fetchFrom(server, 'file:///site/escape.txt')).status).toBe(403);
  });

  it('refuses a path that climbs out of the folder, however it is written', async (): Promise<void> => {
    expect((await fetchFrom(server, 'file:///site/%2E%2E/home/ada/secret.txt')).status).toBe(403);
    expect((await fetchFrom(server, 'file:///site/%2e%2e%2fhome/ada/secret.txt')).status).toBe(403);
  });

  it('says a missing file beside the page isn’t there', async (): Promise<void> => {
    expect((await fetchFrom(server, 'file:///site/missing.png')).status).toBe(404);
  });

  it('never lists a folder', async (): Promise<void> => {
    expect((await fetchFrom(server, 'file:///site/folder')).status).toBe(404);
  });
});
