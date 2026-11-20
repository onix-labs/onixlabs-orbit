/**
 * A notes request that cannot be done: a note or notebook that does not exist, or a request that
 * makes no sense for the note's state.
 */
export class NotesError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'NotesError';
  }
}
