/**
 * How saving a page to notes went: the note's title, and whether the article came with it (`false`
 * when the page had none, so only its link was kept).
 */
export interface SavedPage {
  readonly title: string;
  readonly hasArticle: boolean;
}
