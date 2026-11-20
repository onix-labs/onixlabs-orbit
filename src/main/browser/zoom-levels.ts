/**
 * Each site's zoom, by host. Read while a page navigates, so reads are synchronous.
 */
export abstract class ZoomLevels {
  public abstract factorFor(host: string): number | undefined;

  /** Remembers a site's zoom; 1 forgets it. */
  public abstract set(host: string, factor: number): void;
}
