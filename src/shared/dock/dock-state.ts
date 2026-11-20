import type { DockAppState } from './dock-app-state';

/**
 * Every docked app, in dock order, and the unread total of those that are not muted.
 */
export interface DockState {
  readonly apps: ReadonlyArray<DockAppState>;
  readonly totalUnread: number;
}
