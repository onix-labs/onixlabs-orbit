import { MarkdownCommand } from './markdown-command';
import type { TextEdit } from './text-edit';

const linePrefix: RegExp = /^(\s*)(#{1,6}\s+|>\s?|[-*+]\s+\[[ xX]\]\s+|[-*+]\s+|\d+[.)]\s+)?/;

/**
 * Applies a formatting command to the text and selection, the way a writer expects: marks wrap
 * the selection (or the word at the caret) and come off again when applied twice; line formats
 * (headings, lists, checklists, quotes) apply to every selected line and toggle off when every
 * line already has them; inserted templates select the part to type over.
 * @param edit The text and selection now.
 * @param command The command.
 * @returns Returns the text and selection after it.
 */
export function applyMarkdownCommand(edit: TextEdit, command: MarkdownCommand): TextEdit {
  switch (command) {
    case MarkdownCommand.Bold:
      return wrap(edit, '**', 'bold text');
    case MarkdownCommand.Italic:
      return wrap(edit, '*', 'italic text');
    case MarkdownCommand.Strikethrough:
      return wrap(edit, '~~', 'struck text');
    case MarkdownCommand.InlineCode:
      return wrap(edit, '`', 'code');
    case MarkdownCommand.Heading1:
      return prefixLines(edit, (): string => '# ');
    case MarkdownCommand.Heading2:
      return prefixLines(edit, (): string => '## ');
    case MarkdownCommand.Heading3:
      return prefixLines(edit, (): string => '### ');
    case MarkdownCommand.BulletList:
      return prefixLines(edit, (): string => '- ');
    case MarkdownCommand.NumberedList:
      return prefixLines(edit, (index: number): string => `${String(index + 1)}. `);
    case MarkdownCommand.Checklist:
      return prefixLines(edit, (): string => '- [ ] ');
    case MarkdownCommand.Quote:
      return prefixLines(edit, (): string => '> ');
    case MarkdownCommand.CodeBlock:
      return codeBlock(edit);
    case MarkdownCommand.Link:
      return link(edit, '');
    case MarkdownCommand.Image:
      return link(edit, '!');
    case MarkdownCommand.Table:
      return insertBlock(edit, '| Column | Column |\n| --- | --- |\n| Cell | Cell |', 2, 8);
    case MarkdownCommand.Rule:
      return insertBlock(edit, '---', 3, 3);
  }
}

function wrap(edit: TextEdit, mark: string, placeholder: string): TextEdit {
  const { text, selectionStart: start, selectionEnd: end }: TextEdit = edit;
  const before: string = text.slice(0, start);
  const selected: string = text.slice(start, end);
  const after: string = text.slice(end);
  if (before.endsWith(mark) && after.startsWith(mark)) {
    return {
      text: `${before.slice(0, -mark.length)}${selected}${after.slice(mark.length)}`,
      selectionStart: start - mark.length,
      selectionEnd: end - mark.length,
    };
  }
  if (selected.length > mark.length * 2 && selected.startsWith(mark) && selected.endsWith(mark)) {
    const inner: string = selected.slice(mark.length, -mark.length);
    return { text: `${before}${inner}${after}`, selectionStart: start, selectionEnd: start + inner.length };
  }
  const content: string = selected === '' ? placeholder : selected;
  return {
    text: `${before}${mark}${content}${mark}${after}`,
    selectionStart: start + mark.length,
    selectionEnd: start + mark.length + content.length,
  };
}

function prefixLines(edit: TextEdit, prefixFor: (index: number) => string): TextEdit {
  const { text, selectionStart, selectionEnd }: TextEdit = edit;
  const lineStart: number = text.lastIndexOf('\n', selectionStart - 1) + 1;
  const nextBreak: number = text.indexOf(
    '\n',
    Math.max(selectionEnd - (selectionEnd > selectionStart ? 1 : 0), selectionStart),
  );
  const lineEnd: number = nextBreak < 0 ? text.length : nextBreak;
  const lines: ReadonlyArray<string> = text.slice(lineStart, lineEnd).split('\n');
  const isOn: boolean = lines.every((line: string, index: number): boolean => {
    const current: string = linePrefix.exec(line)?.[2] ?? '';
    return current !== '' && kindOf(current) === kindOf(prefixFor(index));
  });
  const changed: ReadonlyArray<string> = lines.map((line: string, index: number): string => {
    const match: RegExpExecArray | null = linePrefix.exec(line);
    const indent: string = match?.[1] ?? '';
    const rest: string = line.slice(match?.[0].length ?? 0);
    return isOn ? `${indent}${rest}` : `${indent}${prefixFor(index)}${rest}`;
  });
  const replaced: string = changed.join('\n');
  const delta: number = replaced.length - (lineEnd - lineStart);
  const firstDelta: number = (changed[0]?.length ?? 0) - (lines[0]?.length ?? 0);
  return {
    text: `${text.slice(0, lineStart)}${replaced}${text.slice(lineEnd)}`,
    selectionStart: Math.max(lineStart, selectionStart + firstDelta),
    selectionEnd:
      selectionEnd === selectionStart ? Math.max(lineStart, selectionStart + firstDelta) : selectionEnd + delta,
  };
}

/** A line prefix by kind, so "3. " counts as numbered and "- [x] " as a checklist. */
function kindOf(prefix: string): string {
  return prefix
    .trim()
    .replace(/^\d+[.)]$/, '1.')
    .replace(/^[-*+]/, '-')
    .replace(/\[[ xX]\]$/, '[ ]')
    .replace(/\s+/g, ' ');
}

function codeBlock(edit: TextEdit): TextEdit {
  const { text, selectionStart: start, selectionEnd: end }: TextEdit = edit;
  const selected: string = text.slice(start, end);
  const lead: string = start === 0 || text[start - 1] === '\n' ? '' : '\n';
  const trail: string = end === text.length || text[end] === '\n' ? '' : '\n';
  const body: string = selected === '' ? 'code' : selected.replace(/\n$/, '');
  const opening: string = `${lead}\`\`\`\n`;
  return {
    text: `${text.slice(0, start)}${opening}${body}\n\`\`\`${trail}${text.slice(end)}`,
    selectionStart: start + opening.length,
    selectionEnd: start + opening.length + body.length,
  };
}

function link(edit: TextEdit, bang: string): TextEdit {
  const { text, selectionStart: start, selectionEnd: end }: TextEdit = edit;
  const selected: string = text.slice(start, end);
  const isAddress: boolean = /^https?:\/\/\S+$/.test(selected);
  const label: string = isAddress || selected === '' ? (bang === '' ? 'link text' : 'description') : selected;
  const address: string = isAddress ? selected : 'https://';
  const inserted: string = `${bang}[${label}](${address})`;
  const labelStart: number = start + bang.length + 1;
  const addressStart: number = labelStart + label.length + 2;
  const selectLabel: boolean = isAddress || selected === '';
  return {
    text: `${text.slice(0, start)}${inserted}${text.slice(end)}`,
    selectionStart: selectLabel ? labelStart : addressStart,
    selectionEnd: selectLabel ? labelStart + label.length : addressStart + address.length,
  };
}

function insertBlock(edit: TextEdit, block: string, selectFrom: number, selectTo: number): TextEdit {
  const { text, selectionEnd: end }: TextEdit = edit;
  const nextBreak: number = text.indexOf('\n', end);
  const lineEnd: number = nextBreak < 0 ? text.length : nextBreak;
  const before: string = text.slice(0, lineEnd);
  const lead: string = before === '' ? '' : before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const inserted: string = `${lead}${block}\n`;
  const at: number = lineEnd + lead.length;
  return {
    text: `${before}${inserted}${text.slice(lineEnd)}`,
    selectionStart: at + selectFrom,
    selectionEnd: at + selectTo,
  };
}
