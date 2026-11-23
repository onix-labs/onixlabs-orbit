/** A plain `type/subtype` (RFC 6838 names), with nothing a header could be made of. */
const contentTypePattern: RegExp = /^[a-z0-9][a-z0-9!#$&^_.+-]{0,126}\/[a-z0-9][a-z0-9!#$&^_.+-]{0,126}$/i;

/**
 * A file's type as it may go in a MIME header: the type given when it is a plain `type/subtype`,
 * or `application/octet-stream` for anything else (parameters, line breaks, nonsense).
 * @param contentType The type a window or a service gave.
 * @returns Returns a safe type, in lower case.
 */
export function safeContentType(contentType: string): string {
  return contentTypePattern.test(contentType) ? contentType.toLowerCase() : 'application/octet-stream';
}
