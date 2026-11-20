import { noteLimits } from './note-limits';

/**
 * Tidies tags as typed: no leading `#`, lower case, spaces as dashes, each once.
 * @param tags The tags.
 * @returns Returns the tidy tags, in their first order.
 */
export function normalizeTags(tags: ReadonlyArray<string>): ReadonlyArray<string> {
  const tidy: Array<string> = [];
  for (const tag of tags) {
    const name: string = tag
      .trim()
      .replace(/^#+/, '')
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[,]/g, '')
      .slice(0, noteLimits.tagLength);
    if (name !== '' && !tidy.includes(name)) {
      tidy.push(name);
    }
  }
  return tidy.slice(0, noteLimits.tagCount);
}
