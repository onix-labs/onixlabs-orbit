import type { DockIconOptions } from '@shared/dock/dock-icon-options';

/**
 * The icons a docked app's site offered, kept while its page shows the same favicon, so the app's
 * settings open at once the next time.
 */
export interface CachedIconOptions {
  /** The favicon the page showed when they were fetched. */
  readonly faviconUrl: string;
  readonly options: Promise<DockIconOptions>;
}
