import type { StagedEventFileId } from './staged-event-file-id';

/**
 * A file the user added to an event, kept by the main process until it is sent to the account.
 */
export interface StagedEventFile {
  readonly id: StagedEventFileId;
  /** The name it goes with, made safe. */
  readonly name: string;
  readonly contentType: string;
  /** In bytes. */
  readonly size: number;
}
