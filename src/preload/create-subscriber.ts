import type { EventContract } from '@shared/ipc/event-contract';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { ZodSafeParseResult } from 'zod';

import type { IpcRendererPort } from './ipc-renderer-port';
import type { Subscriber } from './subscriber';

/**
 * Builds the renderer's side of an event contract. Payloads that fail their check are dropped.
 * @param port The channel to the main process.
 * @param contract The contract.
 * @returns Returns the function that adds a listener.
 */
export function createSubscriber<TPayload>(
  port: IpcRendererPort,
  contract: EventContract<TPayload>,
): Subscriber<TPayload> {
  return (listener: (payload: TPayload) => void): Unsubscribe =>
    port.on(contract.channel, (payload: unknown): void => {
      const result: ZodSafeParseResult<TPayload> = contract.payload.safeParse(payload);
      if (result.success) {
        listener(result.data);
      }
    });
}
