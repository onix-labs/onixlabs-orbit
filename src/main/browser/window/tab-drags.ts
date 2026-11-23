import type { TabId } from '@shared/browser/tab-id';

/** How long a drag Orbit's strip started can end in a drop. */
const dragMs: number = 60_000;

/**
 * The tab drag Orbit's own strip started last. A drop on another window's strip moves a tab only
 * when it is that drag's tab, so drag data a web page made up (it can name any tab) moves nothing.
 */
export class TabDrags {
  private last: { readonly tabId: TabId; readonly at: number } | undefined = undefined;

  public constructor(private readonly now: () => number = Date.now) {}

  public started(tabId: TabId): void {
    this.last = { tabId, at: this.now() };
  }

  /**
   * Uses up the drag, if it is this tab's and recent.
   * @returns Returns whether the drop may move the tab.
   */
  public finish(tabId: TabId): boolean {
    const last: { readonly tabId: TabId; readonly at: number } | undefined = this.last;
    this.last = undefined;
    return last?.tabId === tabId && this.now() - last.at <= dragMs;
  }
}
