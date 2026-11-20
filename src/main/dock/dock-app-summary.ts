import type { DockAppId } from '@shared/dock/dock-app-id';

/**
 * A docked app as an agent sees it.
 */
export interface DockAppSummary {
  readonly id: DockAppId;
  readonly name: string;
  readonly homeUrl: string;
  readonly unreadCount: number;
  readonly isMuted: boolean;
}
