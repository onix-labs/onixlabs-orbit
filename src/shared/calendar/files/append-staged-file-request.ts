import type { StagedEventFileId } from './staged-event-file-id';

/**
 * The next piece of a dropped file, in order.
 */
export interface AppendStagedFileRequest {
  readonly id: StagedEventFileId;
  readonly bytes: Uint8Array;
}
