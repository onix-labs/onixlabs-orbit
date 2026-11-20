const linkPattern: RegExp = /\[\[([^[\]\n|]+)(?:\|[^[\]\n]*)?\]\]/g;

/**
 * The titles a note links to with `[[Title]]` or `[[Title|label]]`, each once, in order.
 * Links inside code are ignored.
 * @param body The Markdown source.
 * @returns Returns the titles, trimmed.
 */
export function extractWikiLinks(body: string): ReadonlyArray<string> {
  const titles: Array<string> = [];
  const seen: Set<string> = new Set<string>();
  let inFence: boolean = false;
  for (const line of body.split('\n')) {
    if (/^\s*(`{3,}|~{3,})/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) {
      continue;
    }
    for (const match of line.replace(/`[^`]*`/g, '').matchAll(linkPattern)) {
      const title: string = (match[1] ?? '').trim();
      const key: string = title.toLowerCase();
      if (title !== '' && !seen.has(key)) {
        seen.add(key);
        titles.push(title);
      }
    }
  }
  return titles;
}
