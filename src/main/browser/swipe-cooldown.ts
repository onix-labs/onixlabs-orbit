/** A trackpad's glide after a long swipe lasts about this long. */
const glideMs: number = 1000;

/**
 * Keeps one two-finger swipe from going back twice: the swipe's glide carries on into the page it
 * went to, which would take it for a swipe of its own.
 */
export class SwipeCooldown {
  private readonly lastAt: Map<number, number> = new Map<number, number>();

  public constructor(private readonly now: () => number = Date.now) {}

  /**
   * Whether a page's swipe counts; one that does starts the wait for the next.
   * @param contentsId The page's web contents id.
   */
  public accept(contentsId: number): boolean {
    const now: number = this.now();
    for (const [id, at] of this.lastAt) {
      if (now - at >= glideMs) {
        this.lastAt.delete(id);
      }
    }
    if (this.lastAt.has(contentsId)) {
      return false;
    }
    this.lastAt.set(contentsId, now);
    return true;
  }
}
