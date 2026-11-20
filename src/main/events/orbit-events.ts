import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { OrbitEvent } from '@shared/events/orbit-event';

import type { OrbitEventListener } from './orbit-event-listener';

/**
 * The main process's notice board: parts post what happened, and agents listen to their own part.
 * A failing listener is isolated so it cannot stop the others.
 */
export class OrbitEvents {
  private readonly listeners: Map<OrbitPartName | undefined, Set<OrbitEventListener>> = new Map<
    OrbitPartName | undefined,
    Set<OrbitEventListener>
  >();

  public constructor(private readonly onListenerError: (error: unknown) => void) {}

  public post(event: OrbitEvent): void {
    for (const key of [event.part, undefined]) {
      for (const listener of this.listeners.get(key) ?? []) {
        try {
          listener(event);
        } catch (error: unknown) {
          this.onListenerError(error);
        }
      }
    }
  }

  /**
   * @param part The part to listen to, or `undefined` for every part.
   * @param listener The listener.
   */
  public listen(part: OrbitPartName | undefined, listener: OrbitEventListener): void {
    const set: Set<OrbitEventListener> = this.listeners.get(part) ?? new Set<OrbitEventListener>();
    set.add(listener);
    this.listeners.set(part, set);
  }
}
