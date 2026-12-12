/** What a block of an article is. */
export enum ArticleBlockKind {
  Heading = 'heading',
  Paragraph = 'paragraph',
  Quote = 'quote',
  ListItem = 'list-item',
  Code = 'code',
  /** A picture: its description as text, and its web address. Only when asked for (saving a page). */
  Picture = 'picture',
}

/**
 * One block of an article, as plain text: never HTML, so nothing of the page's markup, scripts or
 * links reaches Orbit's own window. A picture is only an `http(s)` address, which the main process
 * fetches (never the window).
 */
export interface ArticleBlock {
  readonly kind: ArticleBlockKind;
  /** For a heading, 1 to 3. */
  readonly level?: number | undefined;
  readonly text: string;
  /** For a picture, its absolute `http:` or `https:` address. */
  readonly source?: string | undefined;
}

/**
 * The article in a web page, pulled out of the clutter round it (by Mozilla's Readability, in the
 * page's isolated world). Its text is the page's, so it is untrusted wherever it goes.
 */
export interface PageArticle {
  readonly title: string;
  readonly byline?: string | undefined;
  readonly siteName?: string | undefined;
  /** The article's language, as the page says (`en`, `fr-CA`). */
  readonly lang?: string | undefined;
  readonly isRightToLeft: boolean;
  readonly blocks: ReadonlyArray<ArticleBlock>;
}
