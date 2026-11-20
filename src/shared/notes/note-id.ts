import type { NoteIdBrand } from './note-id-brand';

/**
 * Identifies a note. Never reused, even after the note is deleted.
 */
export type NoteId = string & NoteIdBrand;
