import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ChosenEventFiles } from './chosen-event-files';
import { stagedEventFileSchema } from './staged-event-file-schema';

/**
 * Checks {@link ChosenEventFiles}.
 */
export const chosenEventFilesSchema: ZodType<ChosenEventFiles> = z.strictObject({
  files: z.array(stagedEventFileSchema).max(20),
  refused: z.array(z.string().max(255)).max(20),
});
