import { describe, expect, it } from 'vitest';

import { editTable, moveToCell } from './markdown-table';
import { TableCommand } from './table-command';
import type { TextEdit } from './text-edit';

const table: string = 'Before\n\n| Name | Qty |\n| --- | ---: |\n| Milk | 2 |\n\nAfter';

function at(text: string, marker: string): TextEdit {
  const caret: number = text.indexOf(marker);
  return { text, selectionStart: caret, selectionEnd: caret };
}

describe('editTable', (): void => {
  it('adds a row below the caret, with the caret in its first cell', (): void => {
    const edit: TextEdit | undefined = editTable(at(table, 'Milk'), TableCommand.AddRow);
    expect(edit?.text).toBe('Before\n\n| Name | Qty |\n| --- | ---: |\n| Milk | 2 |\n|   |   |\n\nAfter');
    expect(edit?.text.slice(edit.selectionStart, edit.selectionStart + 4)).toBe('  | ');
  });

  it('adds a row from the header as the first body row', (): void => {
    expect(editTable(at(table, 'Qty'), TableCommand.AddRow)?.text).toContain('| ---: |\n|   |   |\n| Milk');
  });

  it('adds a column to the right of the caret', (): void => {
    expect(editTable(at(table, 'Name'), TableCommand.AddColumn)?.text).toBe(
      'Before\n\n| Name | Column | Qty |\n| --- | --- | ---: |\n| Milk |   | 2 |\n\nAfter',
    );
  });

  it('removes the caret row and column, keeping the rest exactly as typed', (): void => {
    expect(editTable(at(table, 'Milk'), TableCommand.RemoveRow)?.text).toBe(
      'Before\n\n| Name | Qty |\n| --- | ---: |\n\nAfter',
    );
    expect(editTable(at(table, '2 |'), TableCommand.RemoveColumn)?.text).toBe(
      'Before\n\n| Name |\n| --- |\n| Milk |\n\nAfter',
    );
  });

  it('will not remove the header or the only column, and does nothing outside a table', (): void => {
    expect(editTable(at(table, 'Name'), TableCommand.RemoveRow)).toBeUndefined();
    expect(editTable(at('| A |\n| - |', 'A'), TableCommand.RemoveColumn)).toBeUndefined();
    expect(editTable(at(table, 'After'), TableCommand.AddRow)).toBeUndefined();
    expect(editTable(at('a | b\nnot a table', 'b'), TableCommand.AddRow)).toBeUndefined();
  });

  it('works on tables without outer bars and with escaped bars in cells', (): void => {
    expect(editTable(at('A | B\n--|--\nx \\| y | z', 'z'), TableCommand.AddColumn)?.text).toBe(
      'A | B| Column \n--|--| --- \nx \\| y | z|   ',
    );
  });
});

describe('moveToCell', (): void => {
  it('moves to the next and previous cell, skipping the delimiter row', (): void => {
    const next: TextEdit | undefined = moveToCell(at(table, 'Qty'), false);
    expect(next?.text.slice(next.selectionStart)).toMatch(/^Milk/);
    const back: TextEdit | undefined = moveToCell(at(table, 'Milk'), true);
    expect(back?.text.slice(back.selectionStart)).toMatch(/^Qty/);
  });

  it('adds a row after the last cell', (): void => {
    expect(moveToCell(at(table, '2 |'), false)?.text).toContain('| Milk | 2 |\n|   |   |');
  });

  it('leaves Tab alone outside a table', (): void => {
    expect(moveToCell(at(table, 'Before'), false)).toBeUndefined();
  });
});
