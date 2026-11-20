import { randomUUID } from 'node:crypto';

import type { DockAppId } from '@shared/dock/dock-app-id';
import { isDockAppId } from '@shared/dock/is-dock-app-id';

/**
 * Hands out new docked apps' ids. Random, so an id (and the session named after it) is never
 * reused, even after an app is removed and another docked.
 */
export class DockAppIdSource {
  public take(): DockAppId {
    const id: string = randomUUID();
    if (!isDockAppId(id)) {
      throw new Error(`${id} is not a docked app id.`);
    }
    return id;
  }
}
