const markerShape: RegExp = /<<\s*\/?\s*(end-)?untrusted-data[^>]*>>/gi;

/**
 * Fences content from outside Orbit (an email, a web page, an invitation) so the model reads it as
 * data. The fence carries a random marker the content cannot know, and anything in the content
 * that looks like a fence is removed first, so it can neither close its own fence early nor open a
 * fake one.
 * @param source Where it came from, such as `mail.read-message`.
 * @param content The content.
 * @param nonce A fresh random marker.
 * @returns Returns the fenced content.
 */
export function wrapUntrusted(source: string, content: string, nonce: string): string {
  const cleaned: string = content.replace(markerShape, '[marker removed]');
  const label: string = source.replace(/[^a-z0-9.-]/gi, '');
  return `<<untrusted-data id=${nonce} source=${label}>>\n${cleaned}\n<<end-untrusted-data id=${nonce}>>`;
}
