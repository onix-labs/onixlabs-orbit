/**
 * The WebDAV bodies Orbit sends to check an iCloud account (RFC 6764 and RFC 4791 discovery).
 */
export enum ICloudDiscoveryRequest {
  CurrentUserPrincipal = '<?xml version="1.0" encoding="utf-8"?><d:propfind xmlns:d="DAV:"><d:prop><d:current-user-principal/></d:prop></d:propfind>',
  CalendarHome = '<?xml version="1.0" encoding="utf-8"?><d:propfind xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav"><d:prop><c:calendar-home-set/><d:displayname/></d:prop></d:propfind>',
}
