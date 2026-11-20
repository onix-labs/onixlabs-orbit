import type { DockAppId } from '@shared/dock/dock-app-id';

/**
 * The answer of the `browser.open-dock-app` action.
 */
export interface DockAppOpened {
  readonly id: DockAppId;
  readonly name: string;
}
