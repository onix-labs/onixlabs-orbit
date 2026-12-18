import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import type { ImportedBookmark } from '../bookmarks/imported-bookmark';
import { type ArcSidebar, arcSidebarOf, readArcSidebar } from './read-arc-sidebar';

const fixtures: string = join(__dirname, 'fixtures');

function bookmark(title: string, url: string): ImportedBookmark {
  return { title, url, children: [] };
}

function folder(title: string, children: ReadonlyArray<ImportedBookmark>): ImportedBookmark {
  return { title, url: undefined, children };
}

describe('readArcSidebar', (): void => {
  it('reads one space’s favourites and pinned tabs, with its folders, and no folder for the space', async (): Promise<void> => {
    const sidebar: ArcSidebar = await readArcSidebar(join(fixtures, 'arc-sidebar-one-space.json'), 'Default');
    expect(sidebar.bookmarks).toEqual<ReadonlyArray<ImportedBookmark>>([
      bookmark('Inbox (3)', 'https://mail.example/'),
      // The item's own title wins over the page's saved one.
      bookmark('Team wiki', 'https://wiki.example/'),
      folder('Reading', [
        bookmark('A story', 'https://news.example/story'),
        folder('Deep', [bookmark('Deep page', 'https://deep.example/')]),
      ]),
      // No title of either kind: the site's name.
      bookmark('untitled.example', 'https://untitled.example/path'),
    ]);
    expect(sidebar.unpinnedTabs).toBe(1);
  });

  it('puts each space in a folder of its own when there are several, favourites first', async (): Promise<void> => {
    const sidebar: ArcSidebar = await readArcSidebar(join(fixtures, 'arc-sidebar-two-spaces.json'), 'Default');
    expect(sidebar.bookmarks).toEqual<ReadonlyArray<ImportedBookmark>>([
      bookmark('Inbox', 'https://mail.example/'),
      bookmark('Diary', 'https://calendar.example/'),
      folder('Work', [
        bookmark('Board', 'https://tracker.example/board'),
        folder('Specs', [bookmark('Spec one', 'https://specs.example/one')]),
      ]),
      folder('Play', [
        bookmark('recipes.example', 'https://recipes.example/'),
        bookmark('Inbox again', 'https://mail.example/'),
      ]),
    ]);
    expect(sidebar.unpinnedTabs).toBe(3);
  });

  it('reads only the spaces and favourites of the profile asked for', async (): Promise<void> => {
    const sidebar: ArcSidebar = await readArcSidebar(join(fixtures, 'arc-sidebar-two-spaces.json'), 'Profile 1');
    expect(sidebar.bookmarks).toEqual<ReadonlyArray<ImportedBookmark>>([
      bookmark('Another profile', 'https://elsewhere.example/'),
      bookmark('Profile one', 'https://profile-one.example/'),
    ]);
    expect(sidebar.unpinnedTabs).toBe(0);
  });

  it('follows the items’ parents when they don’t list their children, and survives a loop', async (): Promise<void> => {
    const file: unknown = JSON.parse(await readFile(join(fixtures, 'arc-sidebar-one-space.json'), 'utf8'));
    const text: string = JSON.stringify(file)
      .replaceAll('"childrenIds":["story","deep","bookmarklet"]', '"childrenIds":null')
      .replaceAll('"childrenIds":["deep-page"]', '"childrenIds":["deep-page","reading","deep"]');
    const sidebar: ArcSidebar = arcSidebarOf(JSON.parse(text), 'Default');
    expect(sidebar.bookmarks[2]).toEqual<ImportedBookmark>(
      folder('Reading', [
        bookmark('A story', 'https://news.example/story'),
        folder('Deep', [bookmark('Deep page', 'https://deep.example/')]),
      ]),
    );
  });

  it('refuses a file that isn’t a sidebar, and reads nothing from an empty one', (): void => {
    expect((): ArcSidebar => arcSidebarOf({ roots: {} }, 'Default')).toThrow('Arc sidebar');
    expect(arcSidebarOf({ sidebar: { containers: [{ global: {} }] } }, 'Default')).toEqual({
      bookmarks: [],
      unpinnedTabs: 0,
    });
  });
});
