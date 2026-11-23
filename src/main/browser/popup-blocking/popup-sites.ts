/**
 * The sites the user lets open pop-ups without a click, by host.
 */
export abstract class PopupSites {
  public abstract isAllowed(host: string): boolean;

  public abstract allow(host: string): Promise<void>;

  /** Forgets every site, as clearing site permissions does. */
  public abstract clear(): Promise<void>;
}
