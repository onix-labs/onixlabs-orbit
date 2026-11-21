import type { ZodSafeParseResult, ZodType } from 'zod';

import type { NeoBookmark } from './neo-bookmark';
import { neoBookmarkSchema } from './neo-bookmark-schema';
import type { NeoData } from './neo-data';
import type { NeoDockedApp } from './neo-docked-app';
import { neoDockedAppSchema } from './neo-docked-app-schema';
import type { NeoFiles } from './neo-files';
import type { NeoVisit } from './neo-visit';
import { neoVisitSchema } from './neo-visit-schema';

/**
 * Reads Neo's bookmarks (`bookmarks.json`, a list of nodes), history (`history.json`, a list of
 * visits) and docked apps (`configuration.json`'s `dockedViews`), checking every entry.
 * @param files Reads the folder.
 * @param folder Neo's data folder.
 * @returns Returns what could be read.
 */
export async function readNeoData(files: NeoFiles, folder: string): Promise<NeoData> {
  const [bookmarks, history, configuration]: ReadonlyArray<string | undefined> = await Promise.all([
    files.read(folder, 'bookmarks.json'),
    files.read(folder, 'history.json'),
    files.read(folder, 'configuration.json'),
  ]);
  const settings: unknown = parsed(configuration);
  const docked: unknown = typeof settings === 'object' && settings !== null ? Reflect.get(settings, 'dockedViews') : [];
  return {
    isFound: bookmarks !== undefined || history !== undefined || configuration !== undefined,
    bookmarks: entriesOf<NeoBookmark>(parsed(bookmarks), neoBookmarkSchema),
    visits: entriesOf<NeoVisit>(parsed(history), neoVisitSchema),
    dockedApps: entriesOf<NeoDockedApp>(docked, neoDockedAppSchema),
  };
}

function parsed(text: string | undefined): unknown {
  if (text === undefined) {
    return undefined;
  }
  try {
    const value: unknown = JSON.parse(text);
    return value;
  } catch {
    return undefined;
  }
}

function entriesOf<TEntry>(value: unknown, schema: ZodType<TEntry>): ReadonlyArray<TEntry> {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((entry: unknown): Array<TEntry> => {
    const result: ZodSafeParseResult<TEntry> = schema.safeParse(entry);
    return result.success ? [result.data] : [];
  });
}
