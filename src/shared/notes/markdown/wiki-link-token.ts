/**
 * A `[[Title]]` or `[[Title|label]]` link, as the Markdown lexer sees it.
 */
export interface WikiLinkToken {
  readonly type: 'wikiLink';
  readonly raw: string;
  readonly title: string;
  readonly label: string;
}
