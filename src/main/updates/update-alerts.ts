/**
 * Tells the user, outside Settings, that a newer Orbit is ready.
 */
export abstract class UpdateAlerts {
  /** A newer Orbit is out, but waits for the user to ask for it. */
  public abstract available(version: string): void;

  /** A newer Orbit is downloaded and goes in when Orbit closes. */
  public abstract ready(version: string): void;
}
