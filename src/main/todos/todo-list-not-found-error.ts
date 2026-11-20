/**
 * A to-do list that does not exist was asked for.
 */
export class TodoListNotFoundError extends Error {
  public constructor(listId: string) {
    super(`There is no to-do list ${listId}.`);
    this.name = 'TodoListNotFoundError';
  }
}
