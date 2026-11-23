import { z, type ZodType } from 'zod';

import type { TransferRef } from './transfer-ref';
import { transferIdSchema } from './transfer-id-schema';

/**
 * Checks a {@link TransferRef}.
 */
export const transferRefSchema: ZodType<TransferRef> = z.strictObject({ transferId: transferIdSchema });
