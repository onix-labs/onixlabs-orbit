import type { Session } from 'electron';

import { FilterListFetcher } from './filter-list-fetcher';

/** Longer than a list takes on a slow connection; a fetch that takes longer is given up on. */
const timeoutMs: number = 120_000;

/**
 * {@link FilterListFetcher} through a session of its own, without cookies, over HTTPS only. The
 * download is read a piece at a time and given up on as soon as it is larger than a list can be.
 */
export class ElectronFilterListFetcher extends FilterListFetcher {
  public constructor(private readonly session: Session) {
    super();
  }

  public async fetch(url: string, maximumBytes: number): Promise<string | undefined> {
    if (!url.startsWith('https:')) {
      return undefined;
    }
    const response: Response = await this.session.fetch(url, {
      credentials: 'omit',
      signal: AbortSignal.timeout(timeoutMs),
    });
    const length: number = Number(response.headers.get('content-length') ?? '0');
    if (!response.ok || response.body === null || length > maximumBytes) {
      return undefined;
    }
    const reader: ReadableStreamDefaultReader<Uint8Array> = response.body.getReader();
    const pieces: Array<Uint8Array> = [];
    let received: number = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      received += value.byteLength;
      if (received > maximumBytes) {
        await reader.cancel();
        return undefined;
      }
      pieces.push(value);
    }
    return Buffer.concat(pieces).toString('utf8');
  }
}
