import { describe, expect, it } from 'vitest';

import { defaultSearchShortcuts } from './default-search-shortcuts';
import { matchSearchShortcut } from './match-search-shortcut';
import { resolveInput } from './resolve-input';
import type { SearchShortcut } from './search-shortcut';

const searchUrl: string = 'https://search.example/?q=%s';

describe('resolveInput', (): void => {
  it('searches one site with its shortcut', (): void => {
    expect(resolveInput('w cats and dogs', searchUrl, defaultSearchShortcuts)).toBe(
      'https://en.wikipedia.org/w/index.php?search=cats%20and%20dogs',
    );
    expect(resolveInput('W Cats', searchUrl, defaultSearchShortcuts)).toBe(
      'https://en.wikipedia.org/w/index.php?search=Cats',
    );
  });

  it('treats anything else as an address or a search', (): void => {
    expect(resolveInput('w', searchUrl, defaultSearchShortcuts)).toBe('https://search.example/?q=w');
    expect(resolveInput('wat is this', searchUrl, defaultSearchShortcuts)).toBe(
      'https://search.example/?q=wat%20is%20this',
    );
    expect(resolveInput('example.com', searchUrl, defaultSearchShortcuts)).toBe('https://example.com/');
  });

  it('never turns a shortcut into anything but a web address', (): void => {
    const hostile: ReadonlyArray<SearchShortcut> = [{ keyword: 'x', name: 'X', url: 'javascript:alert(%s)' }];
    expect(resolveInput('x 1', searchUrl, hostile)).toBe('https://search.example/?q=javascript%3Aalert(1)');
  });
});

describe('matchSearchShortcut', (): void => {
  it('says which site and words a shortcut searches', (): void => {
    expect(matchSearchShortcut('yt  lofi beats', defaultSearchShortcuts)?.shortcut.name).toBe('YouTube');
    expect(matchSearchShortcut('yt  lofi beats', defaultSearchShortcuts)?.words).toBe('lofi beats');
    expect(matchSearchShortcut('youtube lofi', defaultSearchShortcuts)).toBeUndefined();
  });
});
