/**
 * Orbit's own pages that open in a tab. They are drawn by Orbit's window, never loaded into the
 * tab's web page, so no website can reach them.
 */
export enum InternalPage {
  NewTab = 'new-tab',
  History = 'history',
  Bookmarks = 'bookmarks',
  Permissions = 'permissions',
}
