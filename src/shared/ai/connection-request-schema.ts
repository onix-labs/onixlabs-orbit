import * as z from 'zod';
import type { ZodType } from 'zod';

import { aiConnectionIdSchema } from './ai-connection-id-schema';
import type { ConnectionRequest } from './connection-request';

/**
 * Checks a {@link ConnectionRequest}.
 */
export const connectionRequestSchema: ZodType<ConnectionRequest> = z.strictObject({ id: aiConnectionIdSchema });
