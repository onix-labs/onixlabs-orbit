import { isWebUrl } from '../is-web-url';
import { decodeHtmlEntities } from './decode-html-entities';
import type { ImportedBookmark } from './imported-bookmark';

const token: RegExp = /<DT>\s*<H3[^>]*>([\s\S]*?)<\/H3>|<DT>\s*<A\s([^>]*)>([\s\S]*?)<\/A>|<DL[^>]*>|<\/DL>/gi;
const href: RegExp = /\bHREF\s*=\s*"([^"]*)"/i;

/**
 * A folder being read, with what has been read into it so far.
 */
interface OpenFolder {
  readonly title: string;
  readonly children: Array<ImportedBookmark>;
  isOpened: boolean;
}

/**
 * Reads a bookmarks file in the HTML format every browser exports (the Netscape bookmark file).
 * Lenient, as real files are: tags in any case, missing `<p>`s, stray markup. Only web addresses
 * are kept; `javascript:` bookmarklets and local files are dropped.
 * @param html The file's text.
 * @returns Returns the bookmarks and folders at the top of the file.
 */
export function parseBookmarksHtml(html: string): ReadonlyArray<ImportedBookmark> {
  const top: OpenFolder = { title: '', children: [], isOpened: true };
  const stack: Array<OpenFolder> = [top];
  // A folder's <H3> comes before its <DL>; the folder opens when the <DL> arrives.
  let pending: OpenFolder | undefined = undefined;
  for (const match of html.matchAll(token)) {
    const [whole, folderTitle, attributes, linkTitle] = match;
    const current: OpenFolder = stack.at(-1) ?? top;
    if (folderTitle !== undefined) {
      pending = { title: decodeHtmlEntities(strip(folderTitle)), children: [], isOpened: false };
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
      const closed: OpenFolder | undefined = stack.pop();
      if (closed !== undefined) {
        (stack.at(-1) ?? top).children.push({ title: closed.title, url: undefined, children: closed.children });
      }
    }
  }
  // A file cut short still gives up what was read.
  while (stack.length > 1) {
    const closed: OpenFolder | undefined = stack.pop();
    if (closed !== undefined) {
      (stack.at(-1) ?? top).children.push({ title: closed.title, url: undefined, children: closed.children });
    }
  }
  return top.children;
}

function strip(text: string): string {
  return text.replace(/<[^>]*>/g, '').trim();
}
