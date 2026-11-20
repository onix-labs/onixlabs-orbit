import type { IpcChannel } from '@shared/ipc/ipc-channel';

/**
 * Sends events to Orbit's windows.
 */
export abstract class RendererBroadcaster {
  public abstract broadcast(channel: IpcChannel, payload: unknown): void;

  public abstract sendTo(webContentsId: number, channel: IpcChannel, payload: unknown): void;
}
