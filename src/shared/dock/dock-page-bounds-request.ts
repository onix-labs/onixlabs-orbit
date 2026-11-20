import type { PageBounds } from '../browser/page-bounds';
import type { DockAppId } from './dock-app-id';

/**
 * Where the asking window draws a docked app's page; hidden bounds take it away.
 */
export interface DockPageBoundsRequest {
  readonly appId: DockAppId;
  readonly bounds: PageBounds;
}
