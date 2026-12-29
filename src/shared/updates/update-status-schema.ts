import * as z from 'zod';
import type { ZodType } from 'zod';

import { UpdateStage } from './update-stage';
import type { UpdateStatus } from './update-status';

/**
 * Checks an {@link UpdateStatus}.
 */
export const updateStatusSchema: ZodType<UpdateStatus> = z.object({
  stage: z.enum(UpdateStage),
  version: z.string().optional(),
  problem: z.string().optional(),
  checkedAt: z.iso.datetime().optional(),
});
