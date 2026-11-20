import type { Note } from '@shared/notes/note';
import { NoteState } from '@shared/notes/note-state';

/**
 * The YAML front matter Orbit writes at the top of an exported note, which Obsidian and most other
 * Markdown tools read, and Orbit's own import reads back.
 * @param note The note.
 * @returns Returns the front matter, with its fences and a blank line after.
 */
export function noteFrontMatter(note: Note): string {
  const lines: Array<string> = ['---', `title: ${JSON.stringify(note.title)}`];
  if (note.tags.length > 0) {
    lines.push(`tags: [${note.tags.map((tag: string): string => JSON.stringify(tag)).join(', ')}]`);
  }
  lines.push(`created: ${note.createdAt}`, `updated: ${note.updatedAt}`);
  if (note.isPinned) {
    lines.push('pinned: true');
  }
  if (note.state === NoteState.Archived) {
    lines.push('archived: true');
  }
  lines.push('---', '');
  return `${lines.join('\n')}\n`;
}
