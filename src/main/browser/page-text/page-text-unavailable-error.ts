/**
 * A page's text could not be read: the page went away, has no preload (it is not a web page), or
 * did not answer in time.
 */
export class PageTextUnavailableError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = 'PageTextUnavailableError';
  }
}
