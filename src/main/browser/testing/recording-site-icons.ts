import { SiteIconRecorder } from '../icons/site-icon-recorder';

/**
 * {@link SiteIconRecorder} that remembers what it was shown, for tests.
 */
export class RecordingSiteIcons extends SiteIconRecorder {
  public readonly seenIcons: Array<string> = [];

  public seen(pageUrl: string, iconUrl: string): void {
    this.seenIcons.push(`${pageUrl} ${iconUrl}`);
  }
}
