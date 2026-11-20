import type { IpcChannel } from '@shared/ipc/ipc-channel';

/**
 * A message from a docked app's page on its way to the main process, which checks it again.
 */
export interface DockPageOutgoing {
  readonly channel: IpcChannel;
  readonly payload: unknown;
}
