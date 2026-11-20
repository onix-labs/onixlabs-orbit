import type { IpcChannel } from '@shared/ipc/ipc-channel';

/**
 * Sends an event to every Orbit window.
 */
export abstract class RendererBroadcaster {
  public abstract broadcast(channel: IpcChannel, payload: unknown): void;
}
