import { isAbsolute, relative, resolve } from 'node:path';

/**
 * Whether a path stays inside a folder once resolved, so `..`, absolute paths and odd separators
 * in an imported link, an archive entry or an id cannot reach anything outside it.
 * @param folder The folder.
 * @param path The path, absolute or relative to the folder.
 * @returns Returns `true` when the path is inside the folder (and not the folder itself).
 */
export function isInsideFolder(folder: string, path: string): boolean {
  if (path.includes('\0')) {
    return false;
  }
  const fromFolder: string = relative(resolve(folder), resolve(folder, path));
  return fromFolder !== '' && !fromFolder.startsWith('..') && !isAbsolute(fromFolder);
}
