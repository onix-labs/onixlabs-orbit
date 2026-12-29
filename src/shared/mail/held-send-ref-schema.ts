import * as z from 'zod';
import type { ZodType } from 'zod';

import type { HeldSendRef } from './held-send-ref';

/**
 * Checks a {@link HeldSendRef}.
 */
export const heldSendRefSchema: ZodType<HeldSendRef> = z.strictObject({ heldId: z.int().positive() });
