import type { TextEdit } from './text-edit';

const item: RegExp = /^(\s*)((?:>\s?)*)([-*+]\s+\[[ xX]\]\s+|[-*+]\s+|(\d+)([.)])\s+)(.*)$/;

/**
 * What Enter does at the end of a list item: starts the next item (numbered one higher, with an
 * empty checkbox), or, on an empty item, ends the list.
 * @param edit The text and caret before Enter.
 * @returns Returns the edit to make instead of a plain line break, or `undefined` outside a list.
 */
export function continueList(edit: TextEdit): TextEdit | undefined {
  const { text, selectionStart: caret, selectionEnd }: TextEdit = edit;
  if (caret !== selectionEnd) {
    return undefined;
  }
  const lineStart: number = text.lastIndexOf('\n', caret - 1) + 1;
  const nextBreak: number = text.indexOf('\n', caret);
  const lineEnd: number = nextBreak < 0 ? text.length : nextBreak;
  if (caret !== lineEnd) {
    return undefined;
  }
  const match: RegExpExecArray | null = item.exec(text.slice(lineStart, lineEnd));
  if (match === null) {
    return undefined;
  }
  const [, indent = '', quote = '', marker = '', number, delimiter, rest = '']: ReadonlyArray<string | undefined> =
    match;
  if (rest.trim() === '') {
    return {
      text: `${text.slice(0, lineStart)}${text.slice(lineEnd)}`,
      selectionStart: lineStart,
      selectionEnd: lineStart,
    };
  }
  const next: string =
    number === undefined ? marker.replace(/\[[xX]\]/, '[ ]') : `${String(Number(number) + 1)}${delimiter ?? '.'} `;
  const inserted: string = `\n${indent}${quote}${next}`;
  return {
    text: `${text.slice(0, caret)}${inserted}${text.slice(caret)}`,
    selectionStart: caret + inserted.length,
    selectionEnd: caret + inserted.length,
  };
}
