/**
 * Escapes text for an XML element's content, so a server's token or path can't change the request.
 * @param text The text.
 * @returns Returns it escaped.
 */
export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
