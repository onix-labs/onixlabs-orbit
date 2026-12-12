import type { RemoteTodo } from './remote-todo';

/**
 * What changed at a service since the last sync.
 */
export interface RemotePull {
  /** To-dos created or changed there (a service without change tracking sends every one). */
  readonly changed: ReadonlyArray<RemoteTodo>;
  /** The service's ids of to-dos deleted there. */
  readonly deletedIds: ReadonlyArray<string>;
  /**
   * Every to-do the service has now, from a service that can only say what it has, not what went
   * (Apple Reminders): any Orbit knows there that is missing from it was deleted there, even one
   * Orbit sent since the last pull.
   */
  readonly presentIds?: ReadonlyArray<string> | undefined;
  /** The bookmark for the next sync. */
  readonly nextToken?: string | undefined;
}
