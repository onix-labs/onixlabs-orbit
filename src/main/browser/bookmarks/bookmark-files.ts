import { readFile, stat, writeFile } from 'node:fs/promises';

import type { BookmarkStore } from './bookmark-store';
import { exportBookmarksHtml } from './export-bookmarks-html';
import type { FileChooser } from './file-chooser';
import { parseBookmarksHtml } from './parse-bookmarks-html';

const largestFile: number = 20 * 1024 * 1024;

/**
 * Imports and exports bookmarks as the HTML file every browser reads and writes.
 */
export class BookmarkFiles {
  public constructor(
    private readonly store: BookmarkStore,
    private readonly chooser: FileChooser,
    private readonly today: () => Date = (): Date => new Date(),
  ) {}

  public async import(): Promise<number> {
    const path: string | undefined = await this.chooser.chooseToOpen('Import Bookmarks', ['html', 'htm']);
    if (path === undefined) {
      return 0;
    }
    if ((await stat(path)).size > largestFile) {
      throw new Error('The bookmarks file is too large.');
    }
    const html: string = await readFile(path, 'utf8');
    return this.store.import(`Imported ${this.today().toLocaleDateString('en-GB')}`, parseBookmarksHtml(html));
  }

  public async export(): Promise<boolean> {
    const path: string | undefined = await this.chooser.chooseToSave('Export Bookmarks', 'bookmarks.html');
    if (path === undefined) {
      return false;
    }
    await writeFile(path, exportBookmarksHtml(this.store.bookmarks), 'utf8');
    return true;
  }
}
