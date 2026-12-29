import * as z from 'zod';
import type { ZodType } from 'zod';

import type { LoadOlderRequest } from './load-older-request';
import { mailFolderRefSchema } from './mail-folder-ref-schema';

/**
 * Checks a {@link LoadOlderRequest}.
 */
export const loadOlderRequestSchema: ZodType<LoadOlderRequest> = z.strictObject({
  folder: mailFolderRefSchema.optional(),
});
