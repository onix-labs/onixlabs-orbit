import type { UpdateRelease } from './update-release';

/**
 * Knows the newest published Orbit.
 */
export abstract class UpdateSource {
  /**
   * @returns Returns it, or `undefined` when nothing has been published.
   * @throws Error when it can't be reached, or says something Orbit doesn't accept.
   */
  public abstract newest(): Promise<UpdateRelease | undefined>;
}
