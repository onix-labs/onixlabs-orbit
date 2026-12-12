import type { NotePicture } from './note-picture';

/**
 * A page's picture, fetched and checked, ready to keep with a note.
 */
export interface SavedPicture extends NotePicture {
  /** Where it was on the web, to match it to its place in the article. */
  readonly source: string;
}
