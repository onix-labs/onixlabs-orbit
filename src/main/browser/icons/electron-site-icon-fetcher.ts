import type { Session } from 'electron';

import { toIconDataUrl } from '../../net/to-icon-data-url';
import { SiteIconFetcher } from './site-icon-fetcher';

/** An icon that takes longer than this is given up on. */
const timeoutMs: number = 10_000;

/**
 * {@link SiteIconFetcher} through a session of its own, without cookies: an icon needs no sign-in,
 * and the site learns nothing about the user from the request.
 */
export class ElectronSiteIconFetcher extends SiteIconFetcher {
  public constructor(private readonly session: Session) {
    super();
  }

  public async fetch(url: string): Promise<string | undefined> {
    if (!url.startsWith('https:')) {
      return undefined;
    }
    const response: Response = await this.session.fetch(url, {
      credentials: 'omit',
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) {
      return undefined;
    }
    return toIconDataUrl(response.headers.get('content-type'), new Uint8Array(await response.arrayBuffer()));
  }
}
