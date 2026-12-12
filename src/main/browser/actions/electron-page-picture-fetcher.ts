import { type WebContents, webContents } from 'electron';

import { PagePictureFetcher } from './page-picture-fetcher';

/**
 * {@link PagePictureFetcher} through the page's Electron session, reading no more than it may keep.
 */
export class ElectronPagePictureFetcher extends PagePictureFetcher {
  public async fetch(
    contentsId: number,
    address: string,
    largest: number,
    signal: AbortSignal,
  ): Promise<Uint8Array | undefined> {
    const contents: WebContents | undefined = webContents.fromId(contentsId);
    if (contents === undefined || contents.isDestroyed()) {
      return undefined;
    }
    try {
      const response: Response = await contents.session.fetch(address, { signal, redirect: 'follow' });
      const length: number = Number(response.headers.get('content-length') ?? '0');
      if (!response.ok || response.body === null || length > largest) {
        return undefined;
      }
      const pieces: Array<Uint8Array> = [];
      let size: number = 0;
      const body: AsyncIterable<Uint8Array> = response.body;
      for await (const piece of body) {
        size += piece.byteLength;
        if (size > largest) {
          return undefined;
        }
        pieces.push(piece);
      }
      return Buffer.concat(pieces);
    } catch {
      // A picture that can't be had is left out of the note; the rest is still saved.
      return undefined;
    }
  }
}
