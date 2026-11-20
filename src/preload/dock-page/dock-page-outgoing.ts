import type { PageChannel } from '@shared/ipc/page-channel';

/**
 * A message from a docked app's page on its way to the main process, which checks it again.
 */
export interface DockPageOutgoing {
  readonly channel: PageChannel;
  readonly payload: unknown;
}
