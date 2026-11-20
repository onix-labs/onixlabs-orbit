/**
 * Reads CSV text (RFC 4180: quoted cells may hold commas, quotes and line breaks) into rows.
 * @param text The text.
 * @returns Returns the rows, each a list of cells; blank lines are skipped.
 */
export function parseCsvRows(text: string): ReadonlyArray<ReadonlyArray<string>> {
  const rows: Array<ReadonlyArray<string>> = [];
  let row: Array<string> = [];
  let cell: string = '';
  let isQuoted: boolean = false;
  const source: string = text.replace(/^\uFEFF/, '');
  for (let index: number = 0; index < source.length; index++) {
    const character: string = source.charAt(index);
    if (isQuoted) {
      if (character === '"' && source.charAt(index + 1) === '"') {
        cell += '"';
        index += 1;
      } else if (character === '"') {
        isQuoted = false;
      } else {
        cell += character;
      }
    } else if (character === '"') {
      isQuoted = true;
    } else if (character === ',') {
      row.push(cell);
      cell = '';
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && source.charAt(index + 1) === '\n') {
        index += 1;
      }
      row.push(cell);
      if (row.some((value: string): boolean => value !== '')) {
        rows.push(row);
      }
      row = [];
      cell = '';
    } else {
      cell += character;
    }
  }
  row.push(cell);
  if (row.some((value: string): boolean => value !== '')) {
    rows.push(row);
  }
  return rows;
}
