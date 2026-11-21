import { SiteIconRecorder } from './site-icon-recorder';

/**
 * Keeps no icons: a private window's sites leave nothing behind.
 */
export class NoSiteIconRecorder extends SiteIconRecorder {
  public seen(_pageUrl: string, _iconUrl: string): void {
    // Nothing is kept.
  }
}
