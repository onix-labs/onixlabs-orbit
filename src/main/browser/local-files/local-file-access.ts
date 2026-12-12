import { dirname, isAbsolute, normalize, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { isLocalFileUrl } from './is-local-file-url';

/** More files than a person opens in one run; past it the oldest is forgotten. */
const mostGranted: number = 200;

/**
 * Which local files a browser tab may show, decided only by the user opening one (from Finder,
 * say): never by a web page, a link or an agent. Opening a file lets its page use the files in its
 * own folder and the folders below it (pictures, styles, scripts, as a saved page keeps them), but
 * nothing above that folder and no hidden file or folder (`.ssh`, `.env`) anywhere. Chromium keeps
 * each file page in an origin of its own, so even the files it may use it can show but not read.
 * Grants last until Orbit quits.
 */
export class LocalFileAccess {
  private readonly files: Array<string> = [];

  /**
   * The user opened a file.
   * @param url The file's `file:` address.
   * @returns Returns `false` when it isn't a local file's address.
   */
  public grant(url: string): boolean {
    const path: string | undefined = pathOf(url);
    if (path === undefined) {
      return false;
    }
    if (!this.files.includes(path)) {
      this.files.push(path);
      if (this.files.length > mostGranted) {
        this.files.shift();
      }
    }
    return true;
  }

  /**
   * Whether a file may be loaded: one the user opened, or one in an opened file's folder or below,
   * not hidden.
   * @param url The file's `file:` address.
   */
  public mayLoad(url: string): boolean {
    const path: string | undefined = pathOf(url);
    if (path === undefined) {
      return false;
    }
    return this.files.some((file: string): boolean => file === path || isBeneath(path, dirname(file)));
  }
}

function pathOf(url: string): string | undefined {
  if (!isLocalFileUrl(url)) {
    return undefined;
  }
  try {
    const parsed: URL = new URL(url);
    // A file on another machine (`file://server/share`) is never opened.
    if (parsed.host !== '' && parsed.host !== 'localhost') {
      return undefined;
    }
    const path: string = normalize(fileURLToPath(parsed));
    return isAbsolute(path) ? path : undefined;
  } catch {
    return undefined;
  }
}

function isBeneath(path: string, folder: string): boolean {
  const inside: string = relative(folder, path);
  if (inside === '' || inside.startsWith('..') || isAbsolute(inside)) {
    return false;
  }
  return !inside.split(sep).some((segment: string): boolean => segment.startsWith('.'));
}
