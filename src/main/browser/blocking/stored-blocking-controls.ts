import type { BrowserPreferences } from '@shared/browser/browser-preferences';

import { BlockingControls } from './blocking-controls';
import type { BlockingExceptionStore } from './blocking-exception-store';

/**
 * {@link BlockingControls} over the browser's preferences and the sites blocking is off for.
 */
export class StoredBlockingControls extends BlockingControls {
  public constructor(
    private readonly preferences: () => BrowserPreferences,
    private readonly exceptions: BlockingExceptionStore,
  ) {
    super();
  }

  public isEnabled(): boolean {
    return this.preferences().blockAds;
  }

  public isAllowedSite(host: string): boolean {
    return this.exceptions.has(host);
  }

  public async setAllowedSite(host: string, isAllowed: boolean): Promise<void> {
    await (isAllowed ? this.exceptions.add(host) : this.exceptions.remove(host));
  }
}
