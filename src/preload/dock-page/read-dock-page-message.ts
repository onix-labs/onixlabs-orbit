import type { DockPageBadge } from '@shared/dock/dock-page-badge';
import type { DockPageNotification } from '@shared/dock/dock-page-notification';
import { PageChannel } from '@shared/ipc/page-channel';

import type { DockPageOutgoing } from './dock-page-outgoing';

/**
 * Reads what the page's world reported (as JSON, the only thing that crosses between worlds
 * safely) into a message for the main process. Anything else is dropped. The page can write these
 * itself, so nothing here is trusted: the main process checks every message against its contract.
 * @param detail The event's detail, as the page's world sent it.
 * @returns Returns the message, or `undefined` when it is not one.
 */
export function readDockPageMessage(detail: unknown): DockPageOutgoing | undefined {
  if (typeof detail !== 'string' || detail.length > 4096) {
    return undefined;
  }
  let message: unknown;
  try {
    message = JSON.parse(detail);
  } catch {
    return undefined;
  }
  if (typeof message !== 'object' || message === null) {
    return undefined;
  }
  const kind: unknown = Reflect.get(message, 'kind');
  if (kind === 'notification') {
    const payload: DockPageNotification = {
      id: String(Reflect.get(message, 'id')),
      title: String(Reflect.get(message, 'title') ?? '').slice(0, 256),
      body: String(Reflect.get(message, 'body') ?? '').slice(0, 1024),
      isSilent: Reflect.get(message, 'isSilent') === true,
    };
    return { channel: PageChannel.DockPageNotification, payload };
  }
  if (kind === 'badge') {
    const count: unknown = Reflect.get(message, 'count');
    const payload: DockPageBadge = {
      count: typeof count === 'number' && Number.isFinite(count) ? Math.max(0, Math.floor(count)) : undefined,
    };
    return { channel: PageChannel.DockPageBadge, payload };
  }
  return undefined;
}
