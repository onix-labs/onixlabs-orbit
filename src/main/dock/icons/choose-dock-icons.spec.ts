import { describe, expect, it } from 'vitest';

import { chooseDockIcons } from './choose-dock-icons';
import type { DeclaredIcons } from './declared-icons';
import type { IconCandidate } from './icon-candidate';

const page: string = 'https://app.example/inbox';
const favicon: string = 'https://app.example/favicon.ico';

function icon(name: string, sizes: ReadonlyArray<number>, extra: Partial<IconCandidate> = {}): IconCandidate {
  return { url: `https://app.example/${name}`, sizes, isScalable: false, isMaskable: false, ...extra };
}

function declared(candidates: ReadonlyArray<IconCandidate>, hasAppleTouchIcon: boolean = true): DeclaredIcons {
  return { pageUrl: page, candidates, manifestUrl: undefined, hasAppleTouchIcon };
}

describe('chooseDockIcons', (): void => {
  it('takes the smallest icon of at least 96 pixels first, then larger ones, then the favicon', (): void => {
    expect(
      chooseDockIcons(declared([icon('512.png', [512]), icon('32.png', [32]), icon('192.png', [192])]), favicon),
    ).toEqual(['https://app.example/192.png', 'https://app.example/512.png', 'https://app.example/32.png', favicon]);
  });

  it('counts an icon offered in several sizes by its best one', (): void => {
    expect(
      chooseDockIcons(
        declared([icon('512.png', [512]), icon('both.png', [512, 192]), icon('ico', [16, 32, 48])]),
        favicon,
      ),
    ).toEqual(['https://app.example/both.png', 'https://app.example/512.png', 'https://app.example/ico', favicon]);
  });

  it('takes 96 pixels exactly as large enough', (): void => {
    expect(chooseDockIcons(declared([icon('128.png', [128]), icon('96.png', [96])]), undefined)[0]).toBe(
      'https://app.example/96.png',
    );
  });

  it('takes an SVG after a picture of the wanted size, and over smaller ones', (): void => {
    const svg: IconCandidate = icon('icon.svg', [], { isScalable: true });
    expect(chooseDockIcons(declared([svg, icon('180.png', [180])]), undefined)).toEqual([
      'https://app.example/180.png',
      'https://app.example/icon.svg',
    ]);
    expect(chooseDockIcons(declared([icon('48.png', [48]), svg]), undefined)).toEqual([
      'https://app.example/icon.svg',
      'https://app.example/48.png',
    ]);
  });

  it('prefers an ordinary icon to a maskable one, but a large maskable one to a small icon', (): void => {
    expect(
      chooseDockIcons(
        declared([icon('mask-192.png', [192], { isMaskable: true }), icon('32.png', [32]), icon('any-512.png', [512])]),
        undefined,
      ),
    ).toEqual(['https://app.example/any-512.png', 'https://app.example/mask-192.png', 'https://app.example/32.png']);
  });

  it('leaves out small maskable icons and icons of no known size', (): void => {
    expect(
      chooseDockIcons(declared([icon('mask-48.png', [48], { isMaskable: true }), icon('unsized.png', [])]), favicon),
    ).toEqual([favicon]);
  });

  it('guesses /apple-touch-icon.png when nothing large is named and no touch icon is', (): void => {
    expect(chooseDockIcons(declared([icon('32.png', [32])], false), favicon)).toEqual([
      'https://app.example/apple-touch-icon.png',
      'https://app.example/32.png',
      favicon,
    ]);
    expect(chooseDockIcons(declared([], false), favicon)).toEqual([
      'https://app.example/apple-touch-icon.png',
      favicon,
    ]);
  });

  it('does not guess when the site names a large icon, or a touch icon of its own', (): void => {
    expect(chooseDockIcons(declared([icon('192.png', [192])], false), favicon)).toEqual([
      'https://app.example/192.png',
      favicon,
    ]);
    expect(chooseDockIcons(declared([icon('maskable.png', [192], { isMaskable: true })], false), undefined)).toEqual([
      'https://app.example/maskable.png',
    ]);
    expect(chooseDockIcons(declared([], true), favicon)).toEqual([favicon]);
  });

  it('does not guess on a page that is not https', (): void => {
    expect(chooseDockIcons({ ...declared([], false), pageUrl: 'http://app.example/' }, favicon)).toEqual([favicon]);
  });

  it('tries each address once, and at most four before the favicon', (): void => {
    const many: ReadonlyArray<IconCandidate> = [96, 128, 144, 152, 180, 192].map((size: number): IconCandidate =>
      icon(`${String(size)}.png`, [size]),
    );
    expect(chooseDockIcons(declared([...many, icon('96.png', [96])]), favicon)).toEqual([
      'https://app.example/96.png',
      'https://app.example/128.png',
      'https://app.example/144.png',
      'https://app.example/152.png',
      favicon,
    ]);
    expect(chooseDockIcons(declared([icon('favicon.ico', [32])]), favicon)).toEqual([favicon]);
  });
});
