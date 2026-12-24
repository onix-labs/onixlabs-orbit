/**
 * The licences that come with Orbit: its own, and those of the software it is built on.
 */
export abstract class LicencesFolder {
  /** @returns Returns `false` when the folder could not be opened. */
  public abstract show(): Promise<boolean>;
}
