import type { StagedEventFile } from '@shared/calendar/files/staged-event-file';

/**
 * A file waiting in {@link EventFileStaging}: what it is, how much of it has arrived, and when it
 * was added.
 */
export interface StagedUpload {
  readonly file: StagedEventFile;
  readonly received: number;
  readonly stagedAt: number;
}
