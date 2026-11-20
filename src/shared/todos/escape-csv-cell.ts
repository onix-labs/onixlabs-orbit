/**
 * Writes one CSV cell, quoting it when it holds a comma, quote or line break. Cells that a
 * spreadsheet would run as a formula are prefixed with `'`, so an export can't carry one.
 * @param value The cell's text.
 * @returns Returns the cell as it goes in the file.
 */
export function escapeCsvCell(value: string): string {
  const safe: string = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}
