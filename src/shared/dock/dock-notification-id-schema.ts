import * as z from 'zod';

/**
 * Checks the id a docked app's page gave one of its notifications.
 */
export const dockNotificationIdSchema: z.ZodString = z.string().regex(/^[a-z0-9-]{1,64}$/);
