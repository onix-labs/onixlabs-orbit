import type { LocationProvider, NoPosition, Position } from './location-provider';

/** Hands a page a position, so its own location request is answered with it. */
export abstract class LocationOverride {
  /** @returns Returns whether the page has it. */
  public abstract apply(contentsId: number, position: Position): Promise<boolean>;
}

/** Tells the user about a page's location, over the page. */
export abstract class LocationNotices {
  /** The first time: macOS will ask too, naming Orbit. */
  public abstract explain(contentsId: number): Promise<void>;

  /** The page asked and was allowed, but there is no location, and why. */
  public abstract refused(contentsId: number, reason: string): Promise<void>;
}

/**
 * Supplies a page the location once the user allowed its site to know it: from the Mac's own
 * location service, handed to the page (Chromium has no provider of its own in Electron without a
 * Google key). When there is none, the page is refused and the user told why.
 */
export class LocationSupply {
  /**
   * @param provider Where the location comes from.
   * @param override How the page is given it.
   * @param notices What the user is told.
   * @param wasExplained Whether the user was told macOS asks too; `explained` notes that they were.
   */
  public constructor(
    private readonly provider: LocationProvider,
    private readonly override: LocationOverride,
    private readonly notices: LocationNotices,
    private readonly wasExplained: () => boolean,
    private readonly explained: () => Promise<void>,
  ) {}

  /**
   * @param contentsId The page, allowed to know the location.
   * @returns Returns whether it now has one.
   */
  public async supply(contentsId: number): Promise<boolean> {
    if (!this.wasExplained()) {
      await this.notices.explain(contentsId);
      await this.explained();
    }
    const found: Position | NoPosition = await this.provider.locate();
    if ('refusal' in found) {
      await this.notices.refused(contentsId, found.refusal);
      return false;
    }
    if (!(await this.override.apply(contentsId, found))) {
      await this.notices.refused(contentsId, 'Orbit couldn’t give this page your location.');
      return false;
    }
    return true;
  }
}
