import type { MenuEntry } from '@shared/popups/menu-entry';
import { describe, expect, it } from 'vitest';

import type { PageContextMenuRequest } from '../page-context-menu-request';
import { buildPageMenu } from './build-page-menu';

const plain: PageContextMenuRequest = {
  x: 10,
  y: 10,
  linkUrl: '',
  imageUrl: '',
  selectionText: '',
  isEditable: false,
  canCopy: false,
  canPaste: false,
  canGoBack: true,
  canGoForward: false,
};

function ids(entries: ReadonlyArray<MenuEntry>): ReadonlyArray<string> {
  return entries.map((entry: MenuEntry): string => entry.id);
}

describe('buildPageMenu', (): void => {
  it('offers back, forward and reload on a plain page', (): void => {
    const menu: ReadonlyArray<MenuEntry> = buildPageMenu(plain, true, 'darwin');
    expect(ids(menu)).toEqual(['back', 'forward', 'reload']);
    expect(menu[1]?.disabled).toBe(true);
    expect(menu[0]?.shortcut).toBe('⌘[');
  });

  it('offers what can be done with a link', (): void => {
    expect(ids(buildPageMenu({ ...plain, linkUrl: 'https://a.example/' }, true, 'darwin')).slice(0, 3)).toEqual([
      'open-link-in-new-tab',
      'open-link-in-new-window',
      'copy-link',
    ]);
  });

  it('offers to save an image', (): void => {
    expect(ids(buildPageMenu({ ...plain, imageUrl: 'https://a.example/cat.png' }, true, 'darwin'))).toContain(
      'save-image',
    );
  });

  it('offers to copy and search for selected text', (): void => {
    const menu: ReadonlyArray<MenuEntry> = buildPageMenu(
      { ...plain, selectionText: 'a very long piece of selected text' },
      true,
      'darwin',
    );
    expect(ids(menu).slice(0, 2)).toEqual(['copy', 'search-selection']);
    expect(menu[1]?.label).toBe('Search the Web for “a very long piece of sel…”');
  });

  it('offers paste in a field', (): void => {
    const menu: ReadonlyArray<MenuEntry> = buildPageMenu(
      { ...plain, isEditable: true, canPaste: true },
      true,
      'darwin',
    );
    expect(ids(menu)).toContain('paste');
  });

  it('offers Inspect only when Orbit is not packaged', (): void => {
    expect(ids(buildPageMenu(plain, true, 'darwin'))).not.toContain('inspect');
    expect(ids(buildPageMenu(plain, false, 'darwin')).at(-1)).toBe('inspect');
  });
});
