/** The header lines kept, so a kept list still says what it is and where it came from. */
const headerLines: number = 30;

// Element hiding, scriptlets and HTML filtering: rules for changing pages, which Orbit never does.
const pageRule: RegExp = /#[@$?%]*#|#@?\+js|\$\$/;

/**
 * Keeps a filter list's network rules (which requests to block) and its header, dropping comments,
 * blank lines and the rules that change pages: Orbit blocks requests but never writes into a page.
 * @param text The list, in Adblock Plus syntax.
 * @returns Returns the list as kept.
 */
export function networkFiltersOf(text: string): string {
  return text
    .split(/\r?\n/)
    .filter((line: string, index: number): boolean => {
      const trimmed: string = line.trim();
      if (trimmed === '') {
        return false;
      }
      if (trimmed.startsWith('[') || trimmed.startsWith('!')) {
        return index < headerLines;
      }
      return !pageRule.test(trimmed);
    })
    .join('\n');
}
