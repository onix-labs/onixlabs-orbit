import type { ZodType } from 'zod';

import type { IpcChannel } from './ipc-channel';

/**
 * A message the main process pushes to windows without being asked.
 */
export interface EventContract<TPayload> {
  readonly channel: IpcChannel;
  readonly payload: ZodType<TPayload>;
}
