import type { StagedEventFile } from './staged-event-file';

/**
 * The files the user chose to add to an event: those kept, and the names of any left out for
 * being larger than Orbit sends (or not files at all).
 */
export interface ChosenEventFiles {
  readonly files: ReadonlyArray<StagedEventFile>;
  readonly refused: ReadonlyArray<string>;
}
