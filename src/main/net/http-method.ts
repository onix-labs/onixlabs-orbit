/**
 * The HTTP methods Orbit's API clients use.
 */
export enum HttpMethod {
  Get = 'GET',
  Post = 'POST',
  Patch = 'PATCH',
  Put = 'PUT',
  Delete = 'DELETE',
  /** WebDAV's PROPFIND (RFC 4918), for finding an iCloud account's calendars. */
  Propfind = 'PROPFIND',
}
