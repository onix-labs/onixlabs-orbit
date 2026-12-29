import * as z from 'zod';
import type { ZodType } from 'zod';

import { dockAppIdSchema } from './dock-app-id-schema';
import { dockHomeUrlSchema } from './dock-home-url-schema';
import { DockIconSource } from './dock-icon-source';
import { dockIconUrlSchema } from './dock-icon-url-schema';
import { dockNameSchema } from './dock-name-schema';
import { DockUnreadSource } from './dock-unread-source';
import { DockUserAgent } from './dock-user-agent';
import type { UpdateDockAppRequest } from './update-dock-app-request';

/**
 * Checks an {@link UpdateDockAppRequest}. A chosen picture comes with the `chosen` source, and that
 * source only with a picture, so a request can't leave an app with a chosen icon it never got.
 */
export const updateDockAppRequestSchema: ZodType<UpdateDockAppRequest> = z
  .strictObject({
    appId: dockAppIdSchema,
    name: dockNameSchema.optional(),
    homeUrl: dockHomeUrlSchema.optional(),
    isMuted: z.boolean().optional(),
    userAgent: z.enum(DockUserAgent).optional(),
    unreadSource: z.enum(DockUnreadSource).optional(),
    iconSource: z.enum(DockIconSource).optional(),
    chosenIconUrl: dockIconUrlSchema.optional(),
  })
  .refine(
    (request: UpdateDockAppRequest): boolean =>
      (request.iconSource === DockIconSource.Chosen) === (request.chosenIconUrl !== undefined),
    { message: 'A chosen icon comes with the chosen source, and only then.', path: ['chosenIconUrl'] },
  );
