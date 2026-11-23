import type { AppLogger } from '../../logging/app-logger';
import { checkFilterList, maximumFilterListBytes } from './check-filter-list';
import type { ContentBlocker } from './content-blocker';
import type { FilterEngineBuilder } from './filter-engine-builder';
import type { FilterListFetcher } from './filter-list-fetcher';
import type { FilterListFiles } from './filter-list-files';
import type { FilterListSource } from './filter-list-source';

/** The lists say they are good for four days; a kept copy older than that is fetched again. */
const freshForMs: number = 4 * 24 * 60 * 60 * 1000;
/** How often Orbit looks for newer lists while it runs. */
const checkEveryMs: number = 24 * 60 * 60 * 1000;
/** How long after start-up the first look waits, so it never slows Orbit opening. */
const firstCheckAfterMs: number = 60_000;

/**
 * Keeps the blocker's lists: at start the newest copy Orbit has of each (fetched, else shipped),
 * then newer ones fetched in the background. A fetched list is used only once it checks out as the
 * whole list (see `checkFilterList`); a damaged, cut short or oversized download is dropped and the
 * list before it stays.
 */
export class FilterListUpdater {
  private timer: ReturnType<typeof setTimeout> | undefined = undefined;

  public constructor(
    private readonly sources: ReadonlyArray<FilterListSource>,
    private readonly files: FilterListFiles,
    private readonly fetcher: FilterListFetcher,
    private readonly builder: FilterEngineBuilder,
    private readonly blocker: ContentBlocker,
    private readonly logger: AppLogger,
    private readonly now: () => number = Date.now,
  ) {}

  /** Loads the lists Orbit has, and starts looking for newer ones. */
  public async start(): Promise<void> {
    await this.rebuild();
    this.schedule(firstCheckAfterMs);
  }

  public stop(): void {
    if (this.timer !== undefined) {
      clearTimeout(this.timer);
    }
    this.timer = undefined;
  }

  /**
   * Fetches the lists whose kept copies are out of date, and blocks with them once checked.
   * @returns Returns how many lists were replaced.
   */
  public async refresh(): Promise<number> {
    let replaced: number = 0;
    for (const source of this.sources) {
      const kept: { readonly keptAt: number } | undefined = await this.files.readFetched(source.name);
      if (kept !== undefined && this.now() - kept.keptAt < freshForMs) {
        continue;
      }
      const checked: string | undefined = await this.fetchChecked(source);
      if (checked !== undefined) {
        await this.files.writeFetched(source.name, checked);
        replaced++;
      }
    }
    if (replaced > 0) {
      await this.rebuild();
    }
    return replaced;
  }

  private async fetchChecked(source: FilterListSource): Promise<string | undefined> {
    try {
      const text: string | undefined = await this.fetcher.fetch(source.url, maximumFilterListBytes);
      const checked: string | undefined = text === undefined ? undefined : checkFilterList(text, source);
      if (checked === undefined) {
        this.logger.warn('browser', `Kept the ${source.title} list Orbit has: the one fetched wasn’t the whole list.`);
      }
      return checked;
    } catch (error: unknown) {
      this.logger.info(
        'browser',
        `Could not fetch ${source.title}: ${error instanceof Error ? error.message : 'unknown'}`,
      );
      return undefined;
    }
  }

  // A kept copy is checked again before use, in case it was changed on disk; the shipped copy is
  // used instead of one that fails. Should the engine fail to build, the one before stays.
  private async rebuild(): Promise<void> {
    const lists: Array<string> = [];
    for (const source of this.sources) {
      const fetched: string | undefined = (await this.files.readFetched(source.name))?.text;
      const checked: string | undefined = fetched === undefined ? undefined : checkFilterList(fetched, source);
      lists.push(checked ?? (await this.files.readShipped(source.name)));
    }
    try {
      this.blocker.load(await this.builder.build(lists));
    } catch (error: unknown) {
      this.logger.warn('browser', 'Could not build the blocking engine; the lists before stay.', error);
    }
  }

  private schedule(delayMs: number): void {
    this.timer = setTimeout((): void => {
      void this.refresh()
        .catch((error: unknown): void => {
          this.logger.warn('browser', 'Could not refresh the filter lists.', error);
        })
        .finally((): void => {
          this.schedule(checkEveryMs);
        });
    }, delayMs);
    this.timer.unref();
  }
}
