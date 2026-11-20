import { z, type ZodType } from 'zod';

import type { OpenWindowRequest } from './open-window-request';

/**
 * Checks an {@link OpenWindowRequest}.
 */
export const openWindowRequestSchema: ZodType<OpenWindowRequest> = z.strictObject({ isPrivate: z.boolean() });
