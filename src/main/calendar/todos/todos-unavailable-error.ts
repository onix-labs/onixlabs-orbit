/**
 * The to-dos part's action the calendar needs is not registered, so a to-do can't be changed from
 * the calendar.
 */
export class TodosUnavailableError extends Error {
  public override readonly name: string = 'TodosUnavailableError';

  public constructor(actionName: string) {
    super(`${actionName} is not available.`);
  }
}
