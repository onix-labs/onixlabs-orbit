import { isWebUrl } from '../is-web-url';
import { decodeHtmlEntities } from './decode-html-entities';
import type { ImportedBookmark } from './imported-bookmark';

const token: RegExp = /<DT>\s*<H3([^>]*)>([\s\S]*?)<\/H3>|<DT>\s*<A\s([^>]*)>([\s\S]*?)<\/A>|<DL[^>]*>|<\/DL>/gi;
const href: RegExp = /\bHREF\s*=\s*"([^"]*)"/i;
/** How browsers mark their bookmarks bar and their "other bookmarks" in the file. */
const rootMarker: RegExp = /\b(PERSONAL_TOOLBAR_FOLDER|UNFILED_BOOKMARKS_FOLDER)\s*=\s*"true"/i;
/** The names browsers give the fixed folders at the top of their files, for files that don't mark them. */
const rootNames: ReadonlySet<string> = new Set<string>([
  'bookmarks bar',
  'bookmarks toolbar',
  'bookmarks menu',
  'other bookmarks',
  'favorites bar',
  'favourites bar',
  'other favorites',
  'other favourites',
  'favorites',
  'favourites',
]);

/**
 * A folder being read, with what has been read into it so far.
 */
interface OpenFolder {
  readonly title: string;
  readonly children: Array<ImportedBookmark>;
  isOpened: boolean;
  /** The other browser's own bookmarks bar or "other bookmarks", if it is at the top of the file. */
  readonly isBrowserRoot: boolean;
}

/**
 * Reads a bookmarks file in the HTML format every browser exports (the Netscape bookmark file).
 * Lenient, as real files are: tags in any case, missing `<p>`s, stray markup. Only web addresses
 * are kept; `javascript:` bookmarklets and local files are dropped. Orbit's bookmarks are one list,
 * so the exporting browser's own fixed folders at the top of the file (its bookmarks bar, its "other
 * bookmarks") aren't kept as folders: what is in them goes to the top, in the file's order. Folders
 * the user made stay folders.
 * @param html The file's text.
 * @returns Returns the bookmarks and folders at the top of the file.
 */
export function parseBookmarksHtml(html: string): ReadonlyArray<ImportedBookmark> {
  const top: OpenFolder = { title: '', children: [], isOpened: true, isBrowserRoot: false };
  const stack: Array<OpenFolder> = [top];
  // A folder's <H3> comes before its <DL>; the folder opens when the <DL> arrives.
  let pending: OpenFolder | undefined = undefined;
  for (const match of html.matchAll(token)) {
    const [whole, folderAttributes, folderTitle, attributes, linkTitle] = match;
    const current: OpenFolder = stack.at(-1) ?? top;
    if (folderTitle !== undefined) {
      const title: string = decodeHtmlEntities(strip(folderTitle));
      pending = {
        title,
        children: [],
        isOpened: false,
        isBrowserRoot:
          stack.length === 1 &&
          (rootMarker.test(folderAttributes ?? '') || rootNames.has(title.toLowerCase().replace(/\s+/g, ' '))),
      };
    } else if (attributes !== undefined) {
      const url: string = decodeHtmlEntities(href.exec(attributes)?.[1] ?? '');
      if (isWebUrl(url)) {
        current.children.push({ title: decodeHtmlEntities(strip(linkTitle ?? '')), url, children: [] });
      }
    } else if (whole.toUpperCase().startsWith('<DL')) {
      if (pending !== undefined) {
        pending.isOpened = true;
        stack.push(pending);
        pending = undefined;
      }
    } else if (stack.length > 1) {
      close(stack, top);
    }
  }
  // A file cut short still gives up what was read.
  while (stack.length > 1) {
    close(stack, top);
  }
  return top.children;
}

// Puts the innermost open folder into the one round it: as a folder, or, for the other browser's
// own fixed folders, as what is in it.
function close(stack: Array<OpenFolder>, top: OpenFolder): void {
  const closed: OpenFolder | undefined = stack.pop();
  if (closed === undefined) {
    return;
  }
  const parent: OpenFolder = stack.at(-1) ?? top;
  if (closed.isBrowserRoot) {
    parent.children.push(...closed.children);
  } else {
    parent.children.push({ title: closed.title, url: undefined, children: closed.children });
  }
}

function strip(text: string): string {
  return text.replace(/<[^>]*>/g, '').trim();
}
