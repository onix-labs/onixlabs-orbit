/**
 * The user tried to let an action that sends, deletes, books, pays or shares run without asking.
 */
export class PolicyLockedError extends Error {
  public constructor(name: string) {
    super(`${name} always needs approval and cannot be allowed to run on its own.`);
    this.name = 'PolicyLockedError';
  }
}
