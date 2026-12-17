import type { StagedEventFileId } from './staged-event-file-id';

/**
 * Files the user added and then removed, or left in a window they closed without saving.
 */
export interface ReleaseStagedFilesRequest {
  readonly ids: ReadonlyArray<StagedEventFileId>;
}
