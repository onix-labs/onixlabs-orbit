import type { ZodType } from 'zod';

import type { IpcChannel } from './ipc-channel';

/**
 * A request the renderer sends and the main process answers. Both sides check the shapes with the
 * same schemas, so the two halves cannot drift apart.
 */
export interface InvokeContract<TRequest, TResponse> {
  readonly channel: IpcChannel;
  readonly request: ZodType<TRequest>;
  readonly response: ZodType<TResponse>;
}
