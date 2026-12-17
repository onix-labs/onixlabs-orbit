import type { FileChunkReader } from './file-chunk-reader';

/**
 * A file to add to an event, read a piece at a time so a large one is never held whole.
 */
export interface OutgoingEventFile {
  readonly name: string;
  readonly contentType: string;
  /** In bytes. */
  readonly size: number;
  readonly read: FileChunkReader;
}
