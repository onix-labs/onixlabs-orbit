/** No site needs more; a longer list is not an honest one. */
const maximumTokens: number = 16;
const maximumEdge: number = 4096;
const sizePattern: RegExp = /^(\d{1,4})x(\d{1,4})$/i;

/**
 * Reads the square sizes in an icon's `sizes` (as in `"16x16 32x32"`), from a page or a manifest.
 * Sizes that are not square, are zero or huge, or are not sizes at all (`"any"`) are left out.
 * @param sizes The text, as the site wrote it.
 * @returns Returns each square's edge in pixels, in the order given.
 */
export function parseIconSizes(sizes: string | undefined): ReadonlyArray<number> {
  const edges: Array<number> = [];
  const tokens: ReadonlyArray<string> = (sizes ?? '').trim().split(/\s+/).slice(0, maximumTokens);
  for (const token of tokens) {
    const match: RegExpExecArray | null = sizePattern.exec(token);
    const width: number = Number(match?.[1]);
    const height: number = Number(match?.[2]);
    if (match !== null && width === height && width > 0 && width <= maximumEdge) {
      edges.push(width);
    }
  }
  return edges;
}
