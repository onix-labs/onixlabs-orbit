import { escapeXml } from './escape-xml';

/**
 * The REPORT body that asks a CalDAV calendar what changed since a sync token (RFC 6578): the
 * changed objects' ETags, and the deleted ones as 404s.
 * @param token The token from the last sync.
 * @returns Returns the XML.
 */
export function syncCollectionBody(token: string): string {
  return (
    '<?xml version="1.0" encoding="utf-8"?>' +
    '<d:sync-collection xmlns:d="DAV:">' +
    `<d:sync-token>${escapeXml(token)}</d:sync-token>` +
    '<d:sync-level>1</d:sync-level>' +
    '<d:prop><d:getetag/></d:prop>' +
    '</d:sync-collection>'
  );
}
