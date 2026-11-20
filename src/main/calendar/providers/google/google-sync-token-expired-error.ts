/**
 * Google no longer accepts a calendar's sync token (410 Gone); the window must be fetched whole.
 */
export class GoogleSyncTokenExpiredError extends Error {
  public constructor(options?: ErrorOptions) {
    super('Google no longer accepts the sync token.', options);
    this.name = 'GoogleSyncTokenExpiredError';
  }
}
