import type { EmptyRequest } from '@shared/ipc/empty-request';
import type { InvokeContract } from '@shared/ipc/invoke-contract';

import { createInvoker } from './create-invoker';
import type { Invoker } from './invoker';
import type { IpcRendererPort } from './ipc-renderer-port';

/**
 * Builds the renderer's side of a request contract that takes no input, as a method with no
 * arguments.
 * @param port The channel to the main process.
 * @param contract The contract.
 * @returns Returns the function that sends the request.
 */
export function createEmptyInvoker<TResponse>(
  port: IpcRendererPort,
  contract: InvokeContract<EmptyRequest, TResponse>,
): () => Promise<TResponse> {
  const invoke: Invoker<EmptyRequest, TResponse> = createInvoker(port, contract);
  return async (): Promise<TResponse> => invoke(undefined);
}
