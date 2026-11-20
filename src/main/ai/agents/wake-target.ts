import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { OrbitEvent } from '@shared/events/orbit-event';

/**
 * What the waker wakes. Behind an abstraction so batching and rate limits are tested on their own.
 */
export abstract class WakeTarget {
  public abstract canWake(part: OrbitPartName): Promise<boolean>;

  /** Whether the thing an event is about already has a suggestion, so waking for it again is waste. */
  public abstract isKnown(subjectKey: string): Promise<boolean>;

  public abstract wake(part: OrbitPartName, events: ReadonlyArray<OrbitEvent>): Promise<void>;
}
