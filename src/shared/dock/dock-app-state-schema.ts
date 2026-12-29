import * as z from 'zod';
import type { ZodType } from 'zod';

import { dockAppIdSchema } from './dock-app-id-schema';
import type { DockAppState } from './dock-app-state';
import { DockIconSource } from './dock-icon-source';
import { DockUnreadSource } from './dock-unread-source';
import { DockUserAgent } from './dock-user-agent';

/**
 * Checks a {@link DockAppState}.
 */
export const dockAppStateSchema: ZodType<DockAppState> = z.object({
  id: dockAppIdSchema,
  name: z.string(),
  homeUrl: z.string(),
  iconUrl: z.union([z.string(), z.undefined()]),
  iconSource: z.enum(DockIconSource),
  isMuted: z.boolean(),
  userAgent: z.enum(DockUserAgent),
  unreadSource: z.enum(DockUnreadSource),
  unreadCount: z.number().int().min(0),
  hasUnread: z.boolean(),
  url: z.string(),
  title: z.string(),
  isLoading: z.boolean(),
  canGoBack: z.boolean(),
  canGoForward: z.boolean(),
});
