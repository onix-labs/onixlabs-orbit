/**
 * A sync was asked for a list that is not linked to any service.
 */
export class TodoListNotLinkedError extends Error {
  public constructor(listId: string) {
    super(`The to-do list ${listId} is not linked to a service.`);
    this.name = 'TodoListNotLinkedError';
  }
}
