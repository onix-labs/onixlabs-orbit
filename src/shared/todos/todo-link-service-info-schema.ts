import * as z from 'zod';
import type { ZodType } from 'zod';

import { todoAccountIdSchema } from './todo-account-id-schema';
import type { TodoLinkServiceInfo } from './todo-link-service-info';
import { TodoSyncService } from './todo-sync-service';

/**
 * Checks a {@link TodoLinkServiceInfo}.
 */
export const todoLinkServiceInfoSchema: ZodType<TodoLinkServiceInfo> = z.strictObject({
  service: z.enum(TodoSyncService),
  label: z.string(),
  isAvailable: z.boolean(),
  isExperimental: z.boolean(),
  needsAccount: z.boolean(),
  accounts: z.array(z.strictObject({ id: todoAccountIdSchema, email: z.string(), displayName: z.string() })),
  note: z.string().optional(),
  limits: z.string().optional(),
});
