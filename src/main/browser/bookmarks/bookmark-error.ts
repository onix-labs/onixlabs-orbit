/**
 * A bookmark change that can't be made, such as moving a folder into itself.
 */
export class BookmarkError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = 'BookmarkError';
  }
}
