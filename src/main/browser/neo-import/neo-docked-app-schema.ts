import * as z from 'zod';
import type { ZodType } from 'zod';

import type { NeoDockedApp } from './neo-docked-app';

/**
 * Checks one of Neo's docked apps. Its icons and session are not read: Orbit fetches the site's
 * icon itself, and a docked app's sign-in can't be carried over.
 */
export const neoDockedAppSchema: ZodType<NeoDockedApp> = z.object({
  baseUrl: z.string().max(8192),
  title: z.string().max(2000),
  name: z.string().max(200).optional(),
  muted: z.boolean().optional(),
});
