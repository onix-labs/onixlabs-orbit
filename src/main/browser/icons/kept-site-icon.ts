import type { SiteIcon } from '@shared/browser/site-icon';

/**
 * A kept site icon, with the address it was downloaded from, so a site that changes its icon is
 * downloaded again.
 */
export interface KeptSiteIcon extends SiteIcon {
  readonly sourceUrl: string;
}
