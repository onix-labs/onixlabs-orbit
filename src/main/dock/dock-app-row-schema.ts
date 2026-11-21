import { dockAppIdSchema } from '@shared/dock/dock-app-id-schema';
import { dockHomeUrlSchema } from '@shared/dock/dock-home-url-schema';
import { dockIconUrlSchema } from '@shared/dock/dock-icon-url-schema';
import { DockUserAgent } from '@shared/dock/dock-user-agent';
import { z, type ZodType } from 'zod';

import type { DockAppRow } from './dock-app-row';

/**
 * Checks a `dock_apps` row, so one that no longer passes (after a downgrade, or a hand-edited file)
 * is skipped rather than breaking the dock. An unknown identity falls back to Orbit's own.
 */
export const dockAppRowSchema: ZodType<DockAppRow> = z.object({
  id: dockAppIdSchema,
  name: z.string().min(1),
  homeUrl: dockHomeUrlSchema,
  iconUrl: z.union([dockIconUrlSchema, z.null()]),
  hasChosenIcon: z.number(),
  partition: z.string().regex(/^persist:dock-[0-9a-f-]+$/),
  isMuted: z.number(),
  userAgent: z.enum(DockUserAgent).catch(DockUserAgent.Orbit),
  zoomFactor: z.number().min(0.25).max(5).catch(1),
});
