import { pathToFileURL } from 'node:url';

import { net, protocol } from 'electron';

import { appScheme } from '../security/app-origin';
import { resolveAppAsset } from './resolve-app-asset';

/**
 * Serves Orbit's own pages from `app://orbit/`, a secure origin of their own, instead of `file://`,
 * which would give every page access to every file. Each page gets the content security policy as
 * a header.
 */
export class AppProtocol {
  public constructor(
    private readonly root: string,
    private readonly contentSecurityPolicy: string,
  ) {}

  /** Must run before the app is ready. */
  public static registerScheme(): void {
    protocol.registerSchemesAsPrivileged([
      { scheme: appScheme, privileges: { standard: true, secure: true, supportFetchAPI: true, codeCache: true } },
    ]);
  }

  public handle(): void {
    protocol.handle(appScheme, async (request: GlobalRequest): Promise<GlobalResponse> => this.serve(request));
  }

  private async serve(request: GlobalRequest): Promise<GlobalResponse> {
    const path: string | undefined = resolveAppAsset(this.root, request.url);
    if (path === undefined) {
      return new Response('Not found', { status: 404 });
    }
    const file: GlobalResponse = await net.fetch(pathToFileURL(path).toString());
    const headers: Headers = new Headers(file.headers);
    headers.set('Content-Security-Policy', this.contentSecurityPolicy);
    headers.set('X-Content-Type-Options', 'nosniff');
    return new Response(file.body, { status: file.status, headers });
  }
}
