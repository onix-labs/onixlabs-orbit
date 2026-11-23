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
  let inFence: boolean = false;
  const lines: ReadonlyArray<string> = body.split('\n').map((line: string): string => {
    if (/^\s*(`{3,}|~{3,})/.test(line)) {
      inFence = !inFence;
      return line;
    }
    if (inFence) {
      return line;
    }
    // Inline code is kept aside so a link-like run inside it is never changed.
    return line
      .split(/(`[^`]*`)/)
      .map((part: string): string =>
        part.startsWith('`')
          ? part
          : part.replace(linkPattern, (whole: string, title: string, label: string): string => {
              if (!from.has(titleKey(title)) || title.trim() === to) {
                return whole;
              }
              count += 1;
              return `[[${to}${label}]]`;
            }),
      )
      .join('');
  });
  return { body: lines.join('\n'), count };
}
