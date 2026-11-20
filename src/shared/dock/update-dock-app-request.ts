import type { DockAppId } from './dock-app-id';
import type { DockUserAgent } from './dock-user-agent';

/**
 * A change to a docked app's settings. Fields left out stay as they are; the app keeps its sign-in.
 */
export interface UpdateDockAppRequest {
  readonly appId: DockAppId;
  readonly name?: string | undefined;
  readonly homeUrl?: string | undefined;
  readonly isMuted?: boolean | undefined;
  readonly userAgent?: DockUserAgent | undefined;
  /** An icon the user chose. */
  readonly chosenIconUrl?: string | undefined;
  /** Goes back to the site's own icon. */
  readonly useSiteIcon?: boolean | undefined;
}
