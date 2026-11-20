import type { EventContract } from '@shared/ipc/event-contract';

import type { RendererBroadcaster } from './renderer-broadcaster';

/**
 * Pushes contract-checked events to every window.
 */
export class EventPublisher {
  public constructor(private readonly broadcaster: RendererBroadcaster) {}

  public publish<TPayload>(contract: EventContract<TPayload>, payload: TPayload): void {
    this.broadcaster.broadcast(contract.channel, contract.payload.parse(payload));
  }

  public publishTo<TPayload>(contract: EventContract<TPayload>, webContentsId: number, payload: TPayload): void {
    this.broadcaster.sendTo(webContentsId, contract.channel, contract.payload.parse(payload));
  }
}
