import type { NotePdfStatus } from './note-pdf-status';

/**
 * A note's PDF, read to be drawn inside the note.
 */
export interface NotePdf {
  readonly status: NotePdfStatus;
  /** The file's bytes, when {@link status} is `Ready`. */
  readonly bytes: Uint8Array | undefined;
}
