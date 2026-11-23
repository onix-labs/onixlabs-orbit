/**
 * Restarts Orbit, so a restore can run before the database opens.
 */
export abstract class AppRestarter {
  public abstract restart(): void;
}
