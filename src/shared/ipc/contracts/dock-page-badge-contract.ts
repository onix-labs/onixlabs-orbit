import type { DockPageBadge } from '../../dock/dock-page-badge';
import { dockPageBadgeSchema } from '../../dock/dock-page-badge-schema';
import { PageChannel } from '../page-channel';
import type { PageMessageContract } from '../page-message-contract';

/**
 * From a docked app's page: the site set or cleared its app badge.
 */
export const dockPageBadgeContract: PageMessageContract<DockPageBadge> = {
  channel: PageChannel.DockPageBadge,
  payload: dockPageBadgeSchema,
};
