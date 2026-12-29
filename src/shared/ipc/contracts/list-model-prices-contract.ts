import * as z from 'zod';

import type { ModelPriceInfo } from '../../ai/model-price-info';
import { modelPriceInfoSchema } from '../../ai/model-price-info-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists what every connected model costs, or that its price is unknown.
 */
export const listModelPricesContract: InvokeContract<EmptyRequest, ReadonlyArray<ModelPriceInfo>> = {
  channel: IpcChannel.AiListModelPrices,
  request: emptyRequestSchema,
  response: z.array(modelPriceInfoSchema),
};
