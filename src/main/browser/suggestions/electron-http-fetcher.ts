import type { Session } from 'electron';

import { HttpFetcher } from './http-fetcher';

/**
 * {@link HttpFetcher} over an Electron session of its own, with no cookies or storage shared with
 * any web page.
 */
export class ElectronHttpFetcher extends HttpFetcher {
  public constructor(private readonly session: Session) {
    super();
  }

  public async getJson(url: string, signal: AbortSignal): Promise<unknown> {
    const response: Response = await this.session.fetch(url, { signal, credentials: 'omit', cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`The search engine answered ${String(response.status)}.`);
    }
    const body: unknown = await response.json();
    return body;
  }
}
