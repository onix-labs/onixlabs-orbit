import type { RemoteTodo } from './remote-todo';

/**
 * What changed at a service since the last sync.
 */
export interface RemotePull {
  /** To-dos created or changed there (a service without change tracking sends every one). */
  readonly changed: ReadonlyArray<RemoteTodo>;
  /** The service's ids of to-dos deleted there. */
  readonly deletedIds: ReadonlyArray<string>;
  /** The bookmark for the next sync. */
  readonly nextToken?: string | undefined;
}
