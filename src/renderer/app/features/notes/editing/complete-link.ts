import type { LinkQuery } from './link-query';
import type { TextEdit } from './text-edit';

/**
 * Finishes a `[[link` with a note's title, closing it and putting the caret after it.
 * @param edit The text and caret.
 * @param link The link being typed.
 * @param title The chosen note's title.
 * @returns Returns the edit.
 */
export function completeLink(edit: TextEdit, link: LinkQuery, title: string): TextEdit {
  const caret: number = edit.selectionStart;
  const after: string = edit.text.slice(caret);
  const rest: string = after.startsWith(']]') ? after.slice(2) : after;
  const inserted: string = `[[${title}]]`;
  return {
    text: `${edit.text.slice(0, link.start)}${inserted}${rest}`,
    selectionStart: link.start + inserted.length,
    selectionEnd: link.start + inserted.length,
  };
}
