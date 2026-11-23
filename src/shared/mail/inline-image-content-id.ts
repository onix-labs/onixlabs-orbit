/**
 * The Content-ID a picture in a message Orbit sends goes by, from its staged id: unique, and
 * plain ASCII, as RFC 2392 asks.
 * @param stagedId The picture's staged id.
 * @returns Returns the Content-ID, without angle brackets.
 */
export function inlineImageContentId(stagedId: string): string {
  return `${stagedId}@orbit`;
}
