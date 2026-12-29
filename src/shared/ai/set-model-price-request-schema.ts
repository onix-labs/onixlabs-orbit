import * as z from 'zod';
import type { ZodType } from 'zod';

import type { SetModelPriceRequest } from './set-model-price-request';

const priceSchema: z.ZodNumber = z.number().min(0).max(10_000);

/**
 * Checks a {@link SetModelPriceRequest}: both prices, or neither.
 */
export const setModelPriceRequestSchema: ZodType<SetModelPriceRequest> = z
  .strictObject({
    model: z.string().trim().min(1).max(200),
    inputPerMillion: z.union([priceSchema, z.undefined()]),
    outputPerMillion: z.union([priceSchema, z.undefined()]),
  })
  .refine(
    (request: SetModelPriceRequest): boolean =>
      (request.inputPerMillion === undefined) === (request.outputPerMillion === undefined),
    { message: 'Give both prices, or neither.' },
  );
