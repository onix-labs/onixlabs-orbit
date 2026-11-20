/**
 * A list was asked to link to a second service, or to a service list another Orbit list already
 * uses. One list, one service: linking to several is a known cause of duplicates and lost changes.
 */
export class TodoListAlreadyLinkedError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = 'TodoListAlreadyLinkedError';
  }
}
