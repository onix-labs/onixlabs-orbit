import { ZoomLevels } from './zoom-levels';

/**
 * {@link ZoomLevels} that last as long as the app: for private windows, and for tests.
 */
export class MemoryZoomLevels extends ZoomLevels {
  private readonly factors: Map<string, number> = new Map<string, number>();

  public factorFor(host: string): number | undefined {
    return this.factors.get(host);
  }

  public set(host: string, factor: number): void {
    if (factor === 1) {
      this.factors.delete(host);
    } else {
      this.factors.set(host, factor);
    }
  }
}
