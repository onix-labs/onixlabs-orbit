import * as z from 'zod';

import type { ModelPriceInfo } from '../../ai/model-price-info';
import { modelPriceInfoSchema } from '../../ai/model-price-info-schema';
import type { SetModelPriceRequest } from '../../ai/set-model-price-request';
import { setModelPriceRequestSchema } from '../../ai/set-model-price-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Sets or forgets the user's own price for a model, and lists the prices again.
 */
export const setModelPriceContract: InvokeContract<SetModelPriceRequest, ReadonlyArray<ModelPriceInfo>> = {
  channel: IpcChannel.AiSetModelPrice,
  request: setModelPriceRequestSchema,
  response: z.array(modelPriceInfoSchema),
};
