/**
 * What the padlock's menu at the start of the address bar can do.
 */
export enum SiteMenuCommand {
  /** Lets other sites' cookies through on the page's site, or blocks them there again. */
  ToggleCookies = 'toggle-third-party-cookies',
  /** Clears the site's cookies and stored data, after asking. */
  ClearSiteData = 'clear-site-data',
  /** Opens Site Permissions. */
  Permissions = 'site-permissions',
}
