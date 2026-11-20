/**
 * Reads CSV as Notion and spreadsheets write it (RFC 4180): commas, quoted fields with doubled
 * quotes, and line breaks inside quotes.
 * @param text The CSV text.
 * @returns Returns the rows, each an array of fields.
 */
export function parseCsv(text: string): ReadonlyArray<ReadonlyArray<string>> {
  const rows: Array<Array<string>> = [];
  let row: Array<string> = [];
  let field: string = '';
  let quoted: boolean = false;
  const source: string = text.replace(/^﻿/, '');
  for (let at: number = 0; at < source.length; at++) {
    const character: string = source.charAt(at);
    if (quoted) {
      if (character === '"' && source.charAt(at + 1) === '"') {
        field += '"';
        at++;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
    } else if (character === '"') {
      quoted = true;
    } else if (character === ',') {
      row.push(field);
      field = '';
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && source.charAt(at + 1) === '\n') {
        at++;
      }
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += character;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((each: ReadonlyArray<string>): boolean => each.some((value: string): boolean => value !== ''));
}
