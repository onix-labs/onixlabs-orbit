import type { SiteIcon } from '@shared/browser/site-icon';
import { siteIconSchema } from '@shared/browser/site-icon-schema';
import type { SiteIconsListener } from '@shared/browser/site-icons-listener';

import type { AppLogger } from '../../logging/app-logger';
import { hostOf } from '../host-of';
import type { KeptSiteIcon } from './kept-site-icon';
import { SiteIconRecorder } from './site-icon-recorder';
import type { SiteIconFetcher } from './site-icon-fetcher';
import type { SiteIconStore } from './site-icon-store';

/** How many icons download at once, so a large import of bookmarks doesn't flood the network. */
const downloadsAtOnce: number = 4;

/**
 * The icons of the sites the user visits and bookmarks, one per host, kept so bookmarks can show
 * them. Icons are learnt from the pages tabs show; a bookmarked site the user hasn't visited since
 * has its icon fetched from the site itself, once.
 */
export class SiteIcons extends SiteIconRecorder {
  private readonly kept: Map<string, KeptSiteIcon> = new Map<string, KeptSiteIcon>();
  private readonly listeners: Set<SiteIconsListener> = new Set<SiteIconsListener>();
  /** Hosts with a download waiting or running. */
  private readonly pending: Set<string> = new Set<string>();
  /** Hosts whose own icon was asked for and not found, not asked again until Orbit restarts. */
  private readonly missing: Set<string> = new Set<string>();
  private readonly queue: Array<() => Promise<void>> = [];
  private running: number = 0;

  public constructor(
    private readonly store: SiteIconStore,
    private readonly fetcher: SiteIconFetcher,
    private readonly logger: AppLogger,
    private readonly now: () => number = Date.now,
  ) {
    super();
  }

  public get icons(): ReadonlyArray<SiteIcon> {
    return [...this.kept.values()].map((icon: KeptSiteIcon): SiteIcon => ({ host: icon.host, iconUrl: icon.iconUrl }));
  }

  public async load(): Promise<void> {
    for (const icon of await this.store.list()) {
      this.kept.set(icon.host, icon);
    }
  }

  public onChanged(listener: SiteIconsListener): void {
    this.listeners.add(listener);
  }

  public seen(pageUrl: string, iconUrl: string): void {
    const host: string | undefined = hostOf(pageUrl);
    if (host === undefined || this.kept.get(host)?.sourceUrl === iconUrl || this.pending.has(host)) {
      return;
    }
    this.enqueue(host, iconUrl);
  }

  /**
   * Fetches the icons of bookmarked sites it doesn't have yet, from each site's own `/favicon.ico`.
   * @param urls The bookmarks' addresses.
   */
  public fillFor(urls: ReadonlyArray<string>): void {
    for (const url of urls) {
      const host: string | undefined = hostOf(url);
      if (
        host === undefined ||
        !url.startsWith('https:') ||
        this.kept.has(host) ||
        this.pending.has(host) ||
        this.missing.has(host)
      ) {
        continue;
      }
      this.enqueue(host, `https://${host}/favicon.ico`);
    }
  }

  /** Forgets every icon, with the browser's cached files; they are learnt again as sites are visited. */
  public async clear(): Promise<void> {
    await this.store.clear();
    this.kept.clear();
    this.missing.clear();
    for (const listener of this.listeners) {
      listener([]);
    }
  }

  private enqueue(host: string, source: string): void {
    this.pending.add(host);
    this.queue.push(async (): Promise<void> => this.download(host, source));
    this.next();
  }

  private next(): void {
    while (this.running < downloadsAtOnce) {
      const task: (() => Promise<void>) | undefined = this.queue.shift();
      if (task === undefined) {
        return;
      }
      this.running++;
      void task().finally((): void => {
        this.running--;
        this.next();
      });
    }
  }

  private async download(host: string, source: string): Promise<void> {
    try {
      // A page may give its icon inline; anything else is downloaded.
      const iconUrl: string | undefined = source.startsWith('data:') ? source : await this.fetcher.fetch(source);
      const icon: KeptSiteIcon | undefined =
        iconUrl === undefined || !siteIconSchema.safeParse({ host, iconUrl }).success
          ? undefined
          : { host, iconUrl, sourceUrl: source };
      if (icon === undefined) {
        this.missing.add(host);
        return;
      }
      await this.store.save(icon, this.now());
      this.kept.set(host, icon);
      const icons: ReadonlyArray<SiteIcon> = this.icons;
      for (const listener of this.listeners) {
        listener(icons);
      }
    } catch (error: unknown) {
      this.missing.add(host);
      this.logger.debug('browser', `No icon for ${host}: ${String(error)}`);
    } finally {
      this.pending.delete(host);
    }
  }
}
