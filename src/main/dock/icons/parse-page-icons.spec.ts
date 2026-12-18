import { describe, expect, it } from 'vitest';

import type { DeclaredIcons } from './declared-icons';
import { parsePageIcons } from './parse-page-icons';

const url: string = 'https://app.example/inbox';

interface PageLink {
  readonly rel: string;
  readonly href: string;
  readonly sizes: string;
  readonly type: string;
}

function link(rel: string, href: string, sizes: string = '', type: string = ''): PageLink {
  return { rel, href, sizes, type };
}

describe('parsePageIcons', (): void => {
  it('reads icons, touch icons and the manifest', (): void => {
    const icons: DeclaredIcons | undefined = parsePageIcons({
      url,
      links: [
        link('shortcut icon', 'https://app.example/favicon.ico', '16x16 32x32'),
        link('icon', 'https://app.example/icon.svg', 'any', 'image/svg+xml'),
        link('apple-touch-icon', 'https://app.example/touch.png'),
        link('apple-touch-icon-precomposed', 'https://app.example/old.png', '57x57'),
        link('manifest', 'https://app.example/app.webmanifest'),
        link('manifest', 'https://app.example/second.webmanifest'),
      ],
    });
    expect(icons).toEqual({
      pageUrl: url,
      manifestUrl: 'https://app.example/app.webmanifest',
      hasAppleTouchIcon: true,
      candidates: [
        { url: 'https://app.example/favicon.ico', sizes: [16, 32], isScalable: false, isMaskable: false },
        { url: 'https://app.example/icon.svg', sizes: [], isScalable: true, isMaskable: false },
        { url: 'https://app.example/touch.png', sizes: [180], isScalable: false, isMaskable: false },
        { url: 'https://app.example/old.png', sizes: [57], isScalable: false, isMaskable: false },
      ],
    });
  });

  it('leaves out mask icons, unsized ordinary icons, non-pictures and other links', (): void => {
    const icons: DeclaredIcons | undefined = parsePageIcons({
      url,
      links: [
        link('mask-icon', 'https://app.example/mask.svg'),
        link('icon', 'https://app.example/favicon.ico', 'any'),
        link('icon', 'https://app.example/page.html', '192x192', 'text/html'),
        link('stylesheet', 'https://app.example/site.css'),
        link('iconic', 'https://app.example/x.png', '192x192'),
      ],
    });
    expect(icons?.candidates).toEqual([]);
    expect(icons?.hasAppleTouchIcon).toBe(false);
    expect(icons?.manifestUrl).toBeUndefined();
  });

  it('leaves out icons and a manifest at addresses that are not https', (): void => {
    const icons: DeclaredIcons | undefined = parsePageIcons({
      url,
      links: [
        link('icon', 'http://app.example/192.png', '192x192'),
        link('apple-touch-icon', 'data:image/png;base64,AQID'),
        link('manifest', 'http://app.example/app.webmanifest'),
      ],
    });
    expect(icons?.candidates).toEqual([]);
    expect(icons?.manifestUrl).toBeUndefined();
    // A touch icon was named, even one Orbit won't fetch, so its usual address is not guessed.
    expect(icons?.hasAppleTouchIcon).toBe(true);
  });

  it('refuses an answer that is not one, or too large', (): void => {
    expect(parsePageIcons(undefined)).toBeUndefined();
    expect(parsePageIcons('icons')).toBeUndefined();
    expect(parsePageIcons({ url: 'not a url', links: [] })).toBeUndefined();
    expect(parsePageIcons({ url, links: [{ rel: 'icon' }] })).toBeUndefined();
    expect(
      parsePageIcons({ url, links: Array.from({ length: 33 }, (): PageLink => link('icon', url)) }),
    ).toBeUndefined();
    expect(parsePageIcons({ url, links: [link('icon', `https://a.example/${'a'.repeat(5000)}`)] })).toBeUndefined();
  });
});
