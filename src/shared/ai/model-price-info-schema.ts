import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ModelPriceInfo } from './model-price-info';
import { ModelPriceSource } from './model-price-source';

/**
 * Checks a {@link ModelPriceInfo}.
 */
export const modelPriceInfoSchema: ZodType<ModelPriceInfo> = z.object({
  model: z.string(),
  inputPerMillion: z.union([z.number(), z.undefined()]),
  outputPerMillion: z.union([z.number(), z.undefined()]),
  source: z.enum(ModelPriceSource),
  checkedOn: z.union([z.string(), z.undefined()]),
});
