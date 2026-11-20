/**
 * A ResizeObserver that never reports, for jsdom, which has none. Components still report their
 * size once when they first render.
 */
export class InertResizeObserver implements ResizeObserver {
  public observe(_target: Element): void {
    // Nothing in jsdom ever resizes.
  }

  public unobserve(_target: Element): void {
    // Nothing is observed.
  }

  public disconnect(): void {
    // Nothing is observed.
  }
}
