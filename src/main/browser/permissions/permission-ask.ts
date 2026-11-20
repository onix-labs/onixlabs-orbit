/**
 * One of Chromium's permission requests, from a page.
 */
export interface PermissionAsk {
  readonly contentsId: number;
  /** The address of the frame that asked. */
  readonly url: string;
  readonly permission: string;
  readonly mediaTypes: ReadonlyArray<string>;
}
