/**
 * Who sent a message from a web page, as far as the main process can tell. Never trusted: it only
 * says which page and frame it came from.
 */
export interface PageMessage {
  readonly senderId: number;
  readonly frameUrl: string | undefined;
  readonly isTopFrame: boolean;
}
