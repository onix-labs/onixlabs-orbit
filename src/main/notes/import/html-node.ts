/**
 * One node of a parsed HTML document: an element with its attributes and children, or text.
 */
export interface HtmlNode {
  /** The element's name in lower case, or `#text`. */
  readonly tag: string;
  readonly attributes: ReadonlyMap<string, string>;
  readonly children: Array<HtmlNode>;
  readonly text: string;
}
