import { normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import type { LocalFileAccess } from './local-file-access';
import type { LocalFileReader } from './local-file-reader';
import { localPageContentSecurityPolicy } from './local-page-content-security-policy';

/**
 * Answers every `file:` request in a browser session (it is the session's `file` handler), so
 * Chromium's own file loading is never used there: a file is served only when the user opened it or
 * it sits beside one they opened ({@link LocalFileAccess}), after following links, so a link beside
 * an opened page can't lead elsewhere. Folders are never listed. Each file carries a content
 * security policy that lets the page show the files beside it but never read them.
 */
export class LocalFileServer {
  public constructor(
    private readonly access: LocalFileAccess,
    private readonly reader: LocalFileReader,
  ) {}

  public async serve(request: Request): Promise<Response> {
    const url: string = request.url;
    if (!this.access.mayLoad(url)) {
      return refused();
    }
    let path: string;
    try {
      path = normalize(fileURLToPath(url));
    } catch {
      return refused();
    }
    const real: string | undefined = await this.reader.realPath(path);
    if (real === undefined || !(await this.reader.isFile(real))) {
      return new Response('Not found', { status: 404 });
    }
    if (real !== path && !this.access.mayLoad(pathToFileURL(real).toString())) {
      return refused();
    }
    const file: Response = await this.reader.read(real);
    const headers: Headers = new Headers(file.headers);
    headers.set('Content-Security-Policy', localPageContentSecurityPolicy);
    headers.set('X-Content-Type-Options', 'nosniff');
    return new Response(file.body, { status: file.status, headers });
  }
}

function refused(): Response {
  return new Response('Not allowed', { status: 403 });
}
