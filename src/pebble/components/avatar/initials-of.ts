/**
 * Up to two initials for a name: the first letters of its first and last words.
 * @param name The person's or account's name.
 * @returns Returns the initials, upper-cased, or an empty string for an empty name.
 */
export function initialsOf(name: string): string {
  const words: Array<string> = name
    .trim()
    .split(/\s+/u)
    .filter((word: string): boolean => word !== '');
  const first: string | undefined = words.at(0);
  const last: string | undefined = words.length > 1 ? words.at(-1) : undefined;
  return [first, last]
    .map((word: string | undefined): string => (word === undefined ? '' : (Array.from(word).at(0) ?? '')))
    .join('')
    .toLocaleUpperCase();
}
