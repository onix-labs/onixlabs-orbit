/**
 * A one-way message from a web page's preload, as the main process received it: who sent it, from
 * which frame, and what it carried (not yet checked).
 */
export interface PageMessage {
  readonly senderId: number;
  readonly isTopFrame: boolean;
  readonly payload: unknown;
}
