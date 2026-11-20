/**
 * Whether an action closed a tab: not when it was gone, or its window's tabs are locked.
 */
export interface ClosedTabResult {
  readonly isClosed: boolean;
}
