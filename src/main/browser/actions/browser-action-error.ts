/**
 * A browser action that can't be carried out, such as reading a tab that is not open.
 */
export class BrowserActionError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = 'BrowserActionError';
  }
}
