/**
 * Where the preloads that run in web pages are.
 */
export interface PagePreloads {
  /** Answers the main process's request for the page's text. */
  readonly page: string;
  /** Declines passkey requests while Orbit can't use them. */
  readonly passkeyGuard: string;
}
