import { TableCommand } from './table-command';
import type { TextEdit } from './text-edit';

const delimiterRow: RegExp = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
const cellBar: RegExp = /(?<!\\)\|/g;
/** A new cell: room for the caret between two spaces. */
const emptyCell: string = '   ';

/** A table row split into its cells, keeping every character so it writes back unchanged. */
interface Row {
  readonly indent: string;
  readonly hasLeading: boolean;
  readonly hasTrailing: boolean;
  /** Spaces after the closing bar. */
  readonly trailing: string;
  /** Each cell's text, spaces included. */
  readonly cells: ReadonlyArray<string>;
}

/** The table around the caret. */
interface TableAt {
  /** Where the table's header line starts. */
  readonly start: number;
  readonly lines: ReadonlyArray<string>;
  /** The caret's line, from 0 (the header; 1 is the delimiter row). */
  readonly row: number;
  readonly column: number;
}

/**
 * Edits the Markdown table around the caret: adds a row below or a column to the right, or removes
 * the caret's row or column. Only the cells that change are rewritten; every other character of
 * the table stays as it was typed.
 * @param edit The text and caret.
 * @param command What to do.
 * @returns Returns the edit, or `undefined` when the caret is not in a table or the change cannot
 * be made (removing the header row or the only column).
 */
export function editTable(edit: TextEdit, command: TableCommand): TextEdit | undefined {
  const table: TableAt | undefined = tableAt(edit.text, edit.selectionStart);
  if (table === undefined) {
    return undefined;
  }
  const rows: Array<Row> = table.lines.map(parseRow);
  const width: number = rows[0]?.cells.length ?? 0;
  switch (command) {
    case TableCommand.AddRow: {
      const at: number = Math.max(2, table.row + 1);
      rows.splice(at, 0, { ...shapeOf(rows[0]), cells: Array.from({ length: width }, (): string => emptyCell) });
      return write(edit.text, table, rows, at, 0);
    }
    case TableCommand.RemoveRow: {
      if (table.row < 2) {
        return undefined;
      }
      rows.splice(table.row, 1);
      return write(edit.text, table, rows, Math.min(table.row, rows.length - 1), table.column);
    }
    case TableCommand.AddColumn: {
      const at: number = table.column + 1;
      const added: Array<Row> = rows.map((row: Row, index: number): Row => ({
        ...row,
        cells: insertAt(row.cells, at, index === 0 ? ' Column ' : index === 1 ? ' --- ' : emptyCell),
      }));
      return write(edit.text, table, added, table.row === 1 ? 0 : table.row, at);
    }
    case TableCommand.RemoveColumn: {
      if (width < 2) {
        return undefined;
      }
      const removed: Array<Row> = rows.map((row: Row): Row => ({
        ...row,
        cells: row.cells.filter((_cell: string, index: number): boolean => index !== table.column),
      }));
      return write(edit.text, table, removed, table.row, Math.min(table.column, width - 2));
    }
  }
}

/**
 * What Tab does in a table: moves to the next cell (or back, with Shift), skipping the delimiter
 * row, and adds a row after the last cell.
 * @param edit The text and caret.
 * @param backwards Whether Shift was held.
 * @returns Returns the edit, or `undefined` outside a table (or before its first cell).
 */
export function moveToCell(edit: TextEdit, backwards: boolean): TextEdit | undefined {
  const table: TableAt | undefined = tableAt(edit.text, edit.selectionStart);
  if (table === undefined) {
    return undefined;
  }
  const rows: ReadonlyArray<Row> = table.lines.map(parseRow);
  const width: number = rows[0]?.cells.length ?? 1;
  let row: number = table.row;
  let column: number = table.column + (backwards ? -1 : 1);
  if (table.row === 1) {
    row = backwards ? 0 : 2;
    column = backwards ? width - 1 : 0;
  } else if (column < 0) {
    row = row === 2 ? 0 : row - 1;
    column = width - 1;
  } else if (column >= width) {
    row = row === 0 ? 2 : row + 1;
    column = 0;
  }
  if (row < 0) {
    return undefined;
  }
  if (row >= rows.length) {
    const last: number = lineStartOf(table, rows.length - 1);
    return editTable({ text: edit.text, selectionStart: last, selectionEnd: last }, TableCommand.AddRow);
  }
  const caret: number = cellStart(table.start, rows, row, Math.min(column, (rows[row]?.cells.length ?? 1) - 1));
  return { text: edit.text, selectionStart: caret, selectionEnd: caret };
}

function isRow(line: string | undefined): boolean {
  return line !== undefined && line.includes('|') && line.trim() !== '';
}

function tableAt(text: string, caret: number): TableAt | undefined {
  const lines: ReadonlyArray<string> = text.split('\n');
  let offset: number = 0;
  let index: number = 0;
  while (index < lines.length - 1 && offset + (lines[index]?.length ?? 0) < caret) {
    offset += (lines[index]?.length ?? 0) + 1;
    index++;
  }
  if (!isRow(lines[index])) {
    return undefined;
  }
  let first: number = index;
  while (first > 0 && isRow(lines[first - 1])) {
    first--;
  }
  // The header is the row just above the delimiter row.
  let header: number = first;
  while (header < index && !delimiterRow.test(lines[header + 1] ?? '')) {
    header++;
  }
  if (!delimiterRow.test(lines[header + 1] ?? '')) {
    return undefined;
  }
  let last: number = header + 1;
  while (last + 1 < lines.length && isRow(lines[last + 1])) {
    last++;
  }
  const line: string = lines[index] ?? '';
  const bars: number = (line.slice(0, caret - offset).match(cellBar) ?? []).length;
  const column: number = Math.max(0, bars - (line.trimStart().startsWith('|') ? 1 : 0));
  const width: number = parseRow(lines[header] ?? '').cells.length;
  return {
    start: lines.slice(0, header).reduce((sum: number, each: string): number => sum + each.length + 1, 0),
    lines: lines.slice(header, last + 1),
    row: index - header,
    column: Math.min(column, Math.max(0, width - 1)),
  };
}

function parseRow(line: string): Row {
  const indent: string = /^\s*/.exec(line)?.[0] ?? '';
  let rest: string = line.slice(indent.length);
  const hasLeading: boolean = rest.startsWith('|');
  if (hasLeading) {
    rest = rest.slice(1);
  }
  const end: RegExpExecArray | null = /(?<!\\)\|(\s*)$/.exec(rest);
  if (end !== null) {
    rest = rest.slice(0, end.index);
  }
  return { indent, hasLeading, hasTrailing: end !== null, trailing: end?.[1] ?? '', cells: rest.split(cellBar) };
}

function formatRow(row: Row): string {
  return `${row.indent}${row.hasLeading ? '|' : ''}${row.cells.join('|')}${row.hasTrailing ? '|' : ''}${row.trailing}`;
}

function shapeOf(row: Row | undefined): Row {
  return {
    indent: row?.indent ?? '',
    hasLeading: row?.hasLeading ?? true,
    hasTrailing: row?.hasTrailing ?? true,
    trailing: '',
    cells: [],
  };
}

function insertAt(cells: ReadonlyArray<string>, at: number, cell: string): Array<string> {
  const list: Array<string> = [...cells];
  while (list.length < at) {
    list.push(emptyCell);
  }
  list.splice(at, 0, cell);
  return list;
}

function write(text: string, table: TableAt, rows: ReadonlyArray<Row>, row: number, column: number): TextEdit {
  const before: string = table.lines.join('\n');
  const after: string = rows.map(formatRow).join('\n');
  const caret: number = cellStart(table.start, rows, row, column);
  return {
    text: `${text.slice(0, table.start)}${after}${text.slice(table.start + before.length)}`,
    selectionStart: caret,
    selectionEnd: caret,
  };
}

function lineStartOf(table: TableAt, row: number): number {
  return (
    table.start + table.lines.slice(0, row).reduce((sum: number, line: string): number => sum + line.length + 1, 0)
  );
}

/** Where to put the caret in a cell: after its leading space, if it has one. */
function cellStart(start: number, rows: ReadonlyArray<Row>, row: number, column: number): number {
  let at: number = start;
  for (let index: number = 0; index < row; index++) {
    at += formatRow(rows[index] ?? shapeOf(undefined)).length + 1;
  }
  const target: Row | undefined = rows[row];
  if (target === undefined) {
    return start;
  }
  at += target.indent.length + (target.hasLeading ? 1 : 0);
  for (let index: number = 0; index < column; index++) {
    at += (target.cells[index]?.length ?? 0) + 1;
  }
  return at + ((target.cells[column] ?? '').startsWith(' ') ? 1 : 0);
}
