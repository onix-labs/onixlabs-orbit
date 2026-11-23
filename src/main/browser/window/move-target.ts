/**
 * Another browser window a tab can move to, named by the tab it shows.
 */
export interface MoveTarget {
  readonly windowId: number;
  readonly title: string;
}
