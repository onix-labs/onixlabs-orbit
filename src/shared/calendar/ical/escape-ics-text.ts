/**
 * Escapes text for a TEXT value (SUMMARY, DESCRIPTION, LOCATION).
 * @param text The text.
 * @returns Returns the escaped value.
 */
export function escapeIcsText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}
