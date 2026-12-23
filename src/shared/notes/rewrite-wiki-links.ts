import { mapOutsideCode } from './map-outside-code';
import type { RewrittenLinks } from './rewritten-links';
import { titleKey } from './title-key';

const linkPattern: RegExp = /\[\[([^[\]\n|]+)((?:\|[^[\]\n]*)?)\]\]/g;

/**
 * Points `[[links]]` at a new title: every link whose title matches one of `from` (ignoring case
 * and spacing, as links do) becomes `[[to]]`, keeping a `|label`. Links inside code are left as
 * they are, as they never count as links.
 * @param body The Markdown source.
 * @param from The title keys of the links to change.
 * @param to The new title.
 * @returns Returns the new source and how many links changed.
 */
export function rewriteWikiLinks(body: string, from: ReadonlySet<string>, to: string): RewrittenLinks {
  let count: number = 0;
  const rewritten: string = mapOutsideCode(body, (text: string): string =>
    text.replace(linkPattern, (whole: string, title: string, label: string): string => {
      if (!from.has(titleKey(title)) || title.trim() === to) {
        return whole;
      }
      count += 1;
      return `[[${to}${label}]]`;
    }),
  );
  return { body: rewritten, count };
}
