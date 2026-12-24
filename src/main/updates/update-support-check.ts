import type { UpdateSupport } from './update-support';

/**
 * Finds out whether this copy of Orbit can update itself, so nothing is downloaded that can't go in.
 */
export abstract class UpdateSupportCheck {
  public abstract check(): Promise<UpdateSupport>;
}
