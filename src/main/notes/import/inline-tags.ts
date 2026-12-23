import { mapOutsideCode } from '@shared/notes/map-outside-code';

/** A tag in Obsidian: `#` after a space, then letters, digits, `_`, `-` or `/`, and not only digits. */
const tagPattern: RegExp =
  /(?<=^|\s)#(?![\d/_-]+(?:$|[^\p{L}\p{N}\p{M}_/-]))([\p{L}\p{N}\p{M}\p{Extended_Pictographic}_/-]+)/gu;

/**
 * The tags written in a note's text, as Obsidian counts them. Code is left out, as is `#1`.
 * @param body The Markdown source.
 * @returns Returns the tags without their `#`, in order.
 */
export function inlineTags(body: string): ReadonlyArray<string> {
  const tags: Array<string> = [];
  mapOutsideCode(body, (text: string): string => {
    for (const match of text.matchAll(tagPattern)) {
      tags.push((match[1] ?? '').replace(/\/+$/, ''));
    }
    return text;
  });
  return tags;
}
