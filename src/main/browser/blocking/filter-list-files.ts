/**
 * Where filter lists are kept: the copies shipped with Orbit, and newer ones it fetched.
 */
export abstract class FilterListFiles {
  /** The copy shipped with Orbit. */
  public abstract readShipped(name: string): Promise<string>;

  /**
   * The copy fetched last, if any.
   * @returns Returns its text and when it was kept (milliseconds since 1970).
   */
  public abstract readFetched(name: string): Promise<{ readonly text: string; readonly keptAt: number } | undefined>;

  /** Keeps a newly fetched, checked copy in place of the last, whole or not at all. */
  public abstract writeFetched(name: string, text: string): Promise<void>;
}
