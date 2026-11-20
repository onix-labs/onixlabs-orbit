/**
 * Where a window's visits go. Private windows record nothing.
 */
export abstract class HistoryRecorder {
  /** A page finished navigating to an address. */
  public abstract visited(url: string, title: string): void;

  /** The page at an address told its title after the visit was recorded. */
  public abstract titled(url: string, title: string): void;
}
