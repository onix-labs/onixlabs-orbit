import * as z from 'zod';
import type { ZodType } from 'zod';

import type { NeoImportRequest } from './neo-import-request';

/**
 * Checks a {@link NeoImportRequest}.
 */
export const neoImportRequestSchema: ZodType<NeoImportRequest> = z.strictObject({ chooseFolder: z.boolean() });
