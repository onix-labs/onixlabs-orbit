function escaped(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Formatted notes with the meeting link Orbit adds to plain ones, as a link of its own.
 * @param html The notes, as HTML.
 * @param url The meeting link; empty for none.
 * @returns Returns the HTML, unchanged when the link is already in it.
 */
export function withJoinLink(html: string, url: string): string {
  if (url === '' || html.includes(url)) {
    return html;
  }
  return `${html}<p>Join: <a href="${escaped(url)}">${escaped(url)}</a></p>`;
}
