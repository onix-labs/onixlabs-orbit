import type { IpcChannel } from '@shared/ipc/ipc-channel';

import { RendererBroadcaster } from '../../ipc/renderer-broadcaster';

/**
 * Keeps what would have been sent to windows, for tests.
 */
export class MemoryBroadcaster extends RendererBroadcaster {
  public readonly sent: Array<[IpcChannel, unknown]> = [];

  public broadcast(channel: IpcChannel, payload: unknown): void {
    this.sent.push([channel, payload]);
  }

  public sendTo(_webContentsId: number, channel: IpcChannel, payload: unknown): void {
    this.sent.push([channel, payload]);
  }
}
