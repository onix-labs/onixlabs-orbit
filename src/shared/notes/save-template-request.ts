import type { NoteId } from './note-id';

/**
 * Keeps a note's title, text and tags as a template of this name, replacing one of the same name.
 */
export interface SaveTemplateRequest {
  readonly noteId: NoteId;
  readonly name: string;
}
