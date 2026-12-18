import { describe, expect, it } from 'vitest';

import type { IconCandidate } from './icon-candidate';
import { readManifestIcons } from './read-manifest-icons';

const manifestUrl: string = 'https://app.example/static/app.webmanifest';
const site: string = 'https://app.example/inbox';

interface ManifestIcon {
  readonly src: string;
  readonly sizes: string;
}

async function read(manifest: unknown): Promise<ReadonlyArray<IconCandidate>> {
  const fetched: Array<string> = [];
  const icons: ReadonlyArray<IconCandidate> = await readManifestIcons(
    manifestUrl,
    site,
    async (url: string): Promise<string | undefined> => {
      fetched.push(url);
      return Promise.resolve(typeof manifest === 'string' ? manifest : JSON.stringify(manifest));
    },
  );
  expect(fetched).toEqual([manifestUrl]);
  return icons;
}

describe('readManifestIcons', (): void => {
  it('reads icons relative to the manifest, with their sizes and purpose', async (): Promise<void> => {
    expect(
      await read({
        name: 'App',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', purpose: 'any maskable' },
          { src: 'https://cdn.example/mask.png', sizes: '192x192 512x512', purpose: 'maskable' },
          { src: 'logo.svg', sizes: 'any' },
        ],
      }),
    ).toEqual([
      { url: 'https://app.example/static/icon-192.png', sizes: [192], isScalable: false, isMaskable: false },
      { url: 'https://app.example/icon-512.png', sizes: [512], isScalable: false, isMaskable: false },
      { url: 'https://cdn.example/mask.png', sizes: [192, 512], isScalable: false, isMaskable: true },
      { url: 'https://app.example/static/logo.svg', sizes: [], isScalable: true, isMaskable: false },
    ]);
  });

  it('leaves out monochrome, unsized, non-picture, non-https and malformed icons', async (): Promise<void> => {
    expect(
      await read({
        icons: [
          { src: 'mono.png', sizes: '192x192', purpose: 'monochrome' },
          { src: 'unsized.png' },
          { src: 'wide.png', sizes: '192x96' },
          { src: 'page.html', sizes: '192x192', type: 'text/html' },
          { src: 'http://app.example/plain.png', sizes: '192x192' },
          { src: 42, sizes: '192x192' },
          { sizes: '192x192' },
          'icon.png',
          null,
          { src: 'ok.png', sizes: '96x96', purpose: 7 },
        ],
      }),
    ).toEqual([]);
  });

  it('reads no more than 32 icons', async (): Promise<void> => {
    const icons: ReadonlyArray<ManifestIcon> = Array.from(
      { length: 50 },
      (_: unknown, index: number): ManifestIcon => ({
        src: `${String(index)}.png`,
        sizes: '192x192',
      }),
    );
    expect(await read({ icons })).toHaveLength(32);
  });

  it('gives no icons for a manifest that is not JSON, has none, or cannot be fetched', async (): Promise<void> => {
    expect(await read('<html>Sign in</html>')).toEqual([]);
    expect(await read({ name: 'App' })).toEqual([]);
    expect(await read({ icons: 'icon.png' })).toEqual([]);
    expect(await read(null)).toEqual([]);
    expect(
      await readManifestIcons(manifestUrl, site, async (): Promise<undefined> => Promise.resolve(undefined)),
    ).toEqual([]);
    expect(
      await readManifestIcons(manifestUrl, site, async (): Promise<string> => Promise.reject(new Error('offline'))),
    ).toEqual([]);
  });
});
