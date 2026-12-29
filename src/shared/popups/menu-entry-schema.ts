import * as z from 'zod';
import type { ZodType } from 'zod';

import { MenuEntryKind } from './menu-entry-kind';
import type { MenuEntry } from './menu-entry';

/**
 * Checks a {@link MenuEntry}.
 */
export const menuEntrySchema: ZodType<MenuEntry> = z.strictObject({
  kind: z.enum(MenuEntryKind),
  id: z.string().min(1).max(200),
  label: z.string().max(500),
  icon: z.string().max(64).optional(),
  imageUrl: z
    .string()
    .max(100_000)
    .refine((url: string): boolean => url.startsWith('https:') || url.startsWith('data:image/'))
    .optional(),
  action: z
    .strictObject({ id: z.string().min(1).max(200), label: z.string().max(500), icon: z.string().max(64) })
    .optional(),
  shortcut: z.string().max(32).optional(),
  disabled: z.boolean().optional(),
  checked: z.boolean().optional(),
  destructive: z.boolean().optional(),
});
