/**
 * A public filter list Orbit blocks with: where it comes from, and how to tell a download is it.
 */
export interface FilterListSource {
  /** The file it is kept in, without `.txt`. */
  readonly name: string;
  readonly url: string;
  /** The title its header gives (`! Title: …`). */
  readonly title: string;
}
