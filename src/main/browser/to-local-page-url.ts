import type { Stats } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';

import { isLocalPageUrl } from './is-local-page-url';

/**
 * Turns a file the user opened with Orbit from outside it into the address a tab opens: the file
 * where it really is (after following any links to it), as a `file:` address. Refused unless that
 * real file is an ordinary file that is a web page, so a page-named link to some other file (a
 * password file, an app) never opens.
 * @param path The file's path, as macOS or the command line gave it.
 * @returns Returns the address, or `undefined` when the file may not open.
 */
export async function toLocalPageUrl(path: string): Promise<string | undefined> {
  if (!isAbsolute(path) || /[\u0000-\u001f\u007f]/.test(path)) {
    return undefined;
  }
  let real: string;
  let details: Stats;
  try {
    real = await realpath(path);
    details = await stat(real);
  } catch {
    return undefined;
  }
  if (!details.isFile()) {
    return undefined;
  }
  const url: string = pathToFileURL(real).href;
  return isLocalPageUrl(url) ? url : undefined;
}
