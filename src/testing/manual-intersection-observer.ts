/**
 * An IntersectionObserver a test drives itself, for jsdom, which has none and lays nothing out.
 * Install it with {@link ManualIntersectionObserver.install}, then say what came into view with
 * {@link ManualIntersectionObserver.show}.
 */
export class ManualIntersectionObserver implements IntersectionObserver {
  private static readonly live: Set<ManualIntersectionObserver> = new Set<ManualIntersectionObserver>();

  public readonly root: Element | Document | null;
  public readonly rootMargin: string;
  public readonly scrollMargin: string = '0px';
  public readonly thresholds: ReadonlyArray<number> = [0];
  private readonly targets: Set<Element> = new Set<Element>();

  public constructor(
    private readonly callback: IntersectionObserverCallback,
    options?: IntersectionObserverInit,
  ) {
    this.root = options?.root ?? null;
    this.rootMargin = options?.rootMargin ?? '0px';
    ManualIntersectionObserver.live.add(this);
  }

  /** Puts this observer in place of the global one, until {@link uninstall}. */
  public static install(): void {
    ManualIntersectionObserver.live.clear();
    Reflect.set(globalThis, 'IntersectionObserver', ManualIntersectionObserver);
  }

  public static uninstall(): void {
    ManualIntersectionObserver.live.clear();
    Reflect.deleteProperty(globalThis, 'IntersectionObserver');
  }

  /**
   * Tells every observer watching the elements that they came into view, or left it.
   * @param elements The elements.
   * @param isIntersecting Whether they are in view now.
   */
  public static show(elements: ReadonlyArray<Element>, isIntersecting: boolean = true): void {
    for (const observer of Array.from(ManualIntersectionObserver.live)) {
      const watched: ReadonlyArray<Element> = elements.filter((element: Element): boolean =>
        observer.targets.has(element),
      );
      if (watched.length > 0) {
        observer.callback(
          watched.map((target: Element): IntersectionObserverEntry => entryFor(target, isIntersecting)),
          observer,
        );
      }
    }
  }

  /** How many elements are being watched, across every observer. */
  public static get watchedCount(): number {
    let count: number = 0;
    for (const observer of ManualIntersectionObserver.live) {
      count += observer.targets.size;
    }
    return count;
  }

  public observe(target: Element): void {
    this.targets.add(target);
  }

  public unobserve(target: Element): void {
    this.targets.delete(target);
  }

  public disconnect(): void {
    this.targets.clear();
    ManualIntersectionObserver.live.delete(this);
  }

  public takeRecords(): Array<IntersectionObserverEntry> {
    return [];
  }
}

function entryFor(target: Element, isIntersecting: boolean): IntersectionObserverEntry {
  const box: DOMRectReadOnly = new DOMRect();
  return {
    target,
    isIntersecting,
    intersectionRatio: isIntersecting ? 1 : 0,
    boundingClientRect: box,
    intersectionRect: box,
    rootBounds: null,
    time: 0,
  };
}
