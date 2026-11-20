/**
 * A to-do that does not exist was asked for.
 */
export class TodoNotFoundError extends Error {
  public constructor(todoId: string) {
    super(`There is no to-do ${todoId}.`);
    this.name = 'TodoNotFoundError';
  }
}
