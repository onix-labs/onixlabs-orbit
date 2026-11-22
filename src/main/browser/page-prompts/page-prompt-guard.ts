/** Prompts a page may show before each further one offers to stop it asking. */
const promptsBeforeOffer: number = 2;

/**
 * Keeps a page from trapping the user with prompt after prompt. Counts the prompts each page shows
 * for each site; from the third on, the prompt offers "Stop this page asking", and once the user
 * takes it the page's further prompts for that site are answered "no" without showing anything,
 * until the tab closes.
 */
export class PagePromptGuard {
  private readonly shownCount: Map<string, number> = new Map<string, number>();
  private readonly stopped: Set<string> = new Set<string>();

  /** Whether the user stopped this page asking for this site. */
  public isStopped(contentsId: number, origin: string): boolean {
    return this.stopped.has(keyOf(contentsId, origin));
  }

  /** Whether the next prompt should offer to stop the page asking. */
  public offersStop(contentsId: number, origin: string): boolean {
    return (this.shownCount.get(keyOf(contentsId, origin)) ?? 0) >= promptsBeforeOffer;
  }

  public shown(contentsId: number, origin: string): void {
    const key: string = keyOf(contentsId, origin);
    this.shownCount.set(key, (this.shownCount.get(key) ?? 0) + 1);
  }

  public stop(contentsId: number, origin: string): void {
    this.stopped.add(keyOf(contentsId, origin));
  }

  /** Forgets a page that closed. */
  public forget(contentsId: number): void {
    const prefix: string = `${String(contentsId)} `;
    for (const key of [...this.shownCount.keys()]) {
      if (key.startsWith(prefix)) {
        this.shownCount.delete(key);
      }
    }
    for (const key of [...this.stopped]) {
      if (key.startsWith(prefix)) {
        this.stopped.delete(key);
      }
    }
  }
}

function keyOf(contentsId: number, origin: string): string {
  return `${String(contentsId)} ${origin}`;
}
