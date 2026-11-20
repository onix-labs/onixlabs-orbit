/**
 * Marks a string as a note's id, so it cannot be confused with any other string.
 */
export interface NoteIdBrand {
  readonly noteIdBrand: never;
}
