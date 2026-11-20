import type { NoteId } from './note-id';

const pattern: RegExp = /^note-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Checks that a value has the shape of a note's id (`note-` followed by a UUID).
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isNoteId(value: unknown): value is NoteId {
  return typeof value === 'string' && pattern.test(value);
}
