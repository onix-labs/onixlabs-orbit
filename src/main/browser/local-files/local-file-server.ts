import { normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import type { LocalFileAccess } from './local-file-access';
import type { LocalFileReader } from './local-file-reader';

/**
 * Answers every `file:` request in a browser session (it is the session's `file` handler), so
 * Chromium's own file loading is never used there: a file is served only when the user opened it or
 * it sits beside one they opened ({@link LocalFileAccess}), after following links, so a link beside
 * an opened page can't lead elsewhere. Folders are never listed.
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
    return this.reader.read(real);
  }
}

function refused(): Response {
  return new Response('Not allowed', { status: 403 });
}
