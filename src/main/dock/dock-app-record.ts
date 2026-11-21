import type { DockAppId } from '@shared/dock/dock-app-id';
import type { DockUserAgent } from '@shared/dock/dock-user-agent';

/**
 * A docked app as it is kept in the database.
 */
export interface DockAppRecord {
  readonly id: DockAppId;
  readonly name: string;
  readonly homeUrl: string;
  readonly iconUrl: string | undefined;
  readonly hasChosenIcon: boolean;
  /**
   * The app's session, fixed when it was docked, so changing its home address keeps its sign-in
   * and two apps for the same site stay apart.
   */
  readonly partition: string;
  readonly isMuted: boolean;
  readonly userAgent: DockUserAgent;
  /** How far the app's page is zoomed, where 1 is actual size. */
  readonly zoomFactor: number;
}
