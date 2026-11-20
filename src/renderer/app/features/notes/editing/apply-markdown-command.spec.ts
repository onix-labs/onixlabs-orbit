import { describe, expect, it } from 'vitest';

import { applyMarkdownCommand } from './apply-markdown-command';
import { MarkdownCommand } from './markdown-command';
import type { TextEdit } from './text-edit';

/** Writes an edit as text with the selection in brackets: `a[bc]d`, or `a|d` for a caret. */
function show(edit: TextEdit): string {
  const { text, selectionStart: start, selectionEnd: end }: TextEdit = edit;
  return start === end
    ? `${text.slice(0, start)}|${text.slice(start)}`
    : `${text.slice(0, start)}[${text.slice(start, end)}]${text.slice(end)}`;
}

function at(marked: string): TextEdit {
  const caret: number = marked.indexOf('|');
  if (caret >= 0) {
    const text: string = marked.replace('|', '');
    return { text, selectionStart: caret, selectionEnd: caret };
  }
  const start: number = marked.indexOf('[');
  const end: number = marked.indexOf(']') - 1;
  return { text: marked.replace('[', '').replace(']', ''), selectionStart: start, selectionEnd: end };
}

describe('applyMarkdownCommand', (): void => {
  it('wraps a selection in bold and takes it off again', (): void => {
    const bold: TextEdit = applyMarkdownCommand(at('a [word] b'), MarkdownCommand.Bold);
    expect(show(bold)).toBe('a **[word]** b');
    expect(show(applyMarkdownCommand(bold, MarkdownCommand.Bold))).toBe('a [word] b');
  });

  it('inserts a placeholder to type over when nothing is selected', (): void => {
    expect(show(applyMarkdownCommand(at('a |'), MarkdownCommand.Italic))).toBe('a *[italic text]*');
  });

  it('makes each selected line a heading, a list or a checklist, and toggles it off', (): void => {
    expect(show(applyMarkdownCommand(at('intro\nti|tle'), MarkdownCommand.Heading2))).toBe('intro\n## ti|tle');
    expect(show(applyMarkdownCommand(at('## ti|tle'), MarkdownCommand.Heading2))).toBe('ti|tle');
    expect(show(applyMarkdownCommand(at('## ti|tle'), MarkdownCommand.Heading1))).toBe('# ti|tle');
    expect(applyMarkdownCommand(at('[one\ntwo]'), MarkdownCommand.NumberedList).text).toBe('1. one\n2. two');
    expect(applyMarkdownCommand(at('[- one\n- two]'), MarkdownCommand.Checklist).text).toBe('- [ ] one\n- [ ] two');
    const checked: string = '- [ ] one\n- [x] two';
    expect(
      applyMarkdownCommand(
        { text: checked, selectionStart: 0, selectionEnd: checked.length },
        MarkdownCommand.Checklist,
      ).text,
    ).toBe('one\ntwo');
  });

  it('turns a selected address into a link with its words to type', (): void => {
    expect(show(applyMarkdownCommand(at('see [https://onixlabs.io]'), MarkdownCommand.Link))).toBe(
      'see [[link text]](https://onixlabs.io)',
    );
    expect(show(applyMarkdownCommand(at('see [Orbit]'), MarkdownCommand.Link))).toBe('see [Orbit]([https://])');
  });

  it('inserts a table on its own lines', (): void => {
    expect(applyMarkdownCommand(at('Text|'), MarkdownCommand.Table).text).toBe(
      'Text\n\n| Column | Column |\n| --- | --- |\n| Cell | Cell |\n',
    );
  });

  it('fences a selection as code', (): void => {
    expect(show(applyMarkdownCommand(at('a\n[let x]\nb'), MarkdownCommand.CodeBlock))).toBe('a\n```\n[let x]\n```\nb');
  });
});
