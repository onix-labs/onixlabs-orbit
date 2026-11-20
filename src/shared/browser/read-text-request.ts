/**
 * The main process asking a page's preload for the page's visible text.
 */
export interface ReadTextRequest {
  /** A random token the answer must quote, so an answer can't be mistaken for another's. */
  readonly token: string;
  readonly maxLength: number;
}
