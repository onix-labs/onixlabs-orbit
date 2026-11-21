import type { DockAppId } from '@shared/dock/dock-app-id';
import type { DockUserAgent } from '@shared/dock/dock-user-agent';

/**
 * A row of the `dock_apps` table, read with camel-case column names, once checked.
 */
export interface DockAppRow {
  readonly id: DockAppId;
  readonly name: string;
  readonly homeUrl: string;
  readonly iconUrl: string | null;
  readonly hasChosenIcon: number;
  readonly partition: string;
  readonly isMuted: number;
  readonly userAgent: DockUserAgent;
  readonly zoomFactor: number;
}
