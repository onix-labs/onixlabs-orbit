import { createIpcResultSchema } from '@shared/ipc/create-ipc-result-schema';
import type { InvokeContract } from '@shared/ipc/invoke-contract';
import { IpcErrorCode } from '@shared/ipc/ipc-error-code';
import type { IpcResult } from '@shared/ipc/ipc-result';
import type { ZodSafeParseResult, ZodType } from 'zod';

import type { Invoker } from './invoker';
import { IpcRequestError } from './ipc-request-error';
import type { IpcRendererPort } from './ipc-renderer-port';

/**
 * Builds the renderer's side of a request contract: the request is checked before it is sent, and
 * the response after it arrives.
 * @param port The channel to the main process.
 * @param contract The contract.
 * @returns Returns the function that sends the request.
 */
export function createInvoker<TRequest, TResponse>(
  port: IpcRendererPort,
  contract: InvokeContract<TRequest, TResponse>,
): Invoker<TRequest, TResponse> {
  const resultSchema: ZodType<IpcResult<TResponse>> = createIpcResultSchema<TResponse>(contract.response);
  return async (request: TRequest): Promise<TResponse> => {
    const checked: ZodSafeParseResult<TRequest> = contract.request.safeParse(request);
    if (!checked.success) {
      throw new IpcRequestError(`${contract.channel}: the request is not valid.`, IpcErrorCode.InvalidRequest);
    }
    const raw: unknown = await port.invoke(contract.channel, checked.data);
    const result: ZodSafeParseResult<IpcResult<TResponse>> = resultSchema.safeParse(raw);
    if (!result.success) {
      throw new IpcRequestError(`${contract.channel}: the response is not valid.`, IpcErrorCode.Failed);
    }
    if (!result.data.ok) {
      throw new IpcRequestError(`${contract.channel}: ${result.data.message}`, result.data.code);
    }
    return result.data.value;
  };
}
