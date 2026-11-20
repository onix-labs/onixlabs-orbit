import type { DownloadEntry } from '../../downloads/download-entry';
import { downloadEntrySchema } from '../../downloads/download-entry-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Asks the focused window to warn the user about a dangerous file, which is held until they keep or
 * discard it. Sent to one window only, so the user isn't asked twice.
 */
export const downloadDangerDetectedContract: EventContract<DownloadEntry> = {
  channel: IpcChannel.DownloadsDangerDetected,
  payload: downloadEntrySchema,
};
