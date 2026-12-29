import * as z from 'zod';
import type { ZodType } from 'zod';

import { dockNotificationIdSchema } from './dock-notification-id-schema';
import type { DockPageNotification } from './dock-page-notification';

/**
 * Checks a {@link DockPageNotification}. Web pages are never trusted, so everything is bounded.
 */
export const dockPageNotificationSchema: ZodType<DockPageNotification> = z.strictObject({
  id: dockNotificationIdSchema,
  title: z.string().max(256),
  body: z.string().max(1024),
  isSilent: z.boolean(),
});
