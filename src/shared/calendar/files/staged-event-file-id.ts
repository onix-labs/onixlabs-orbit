import type { StagedEventFileIdBrand } from './staged-event-file-id-brand';

/**
 * A random id the main process gives a file the user added to an event. The window names files
 * only by these ids, never by a path, so it can't make Orbit send a file the user didn't add.
 */
export type StagedEventFileId = string & StagedEventFileIdBrand;
