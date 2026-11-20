/**
 * Whether `url` can be a custom search page: a web address with `%s` where the words go.
 * @param url The address.
 * @returns Returns true when it can.
 */
export function isSearchTemplate(url: string): boolean {
  return /^https?:\/\/\S+$/i.test(url.trim()) && url.includes('%s');
}
