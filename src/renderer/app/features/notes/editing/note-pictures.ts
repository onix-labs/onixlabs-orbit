import type { AttachmentId } from '@shared/notes/attachment-id';

/** The note's own pictures as far as they are known: those that have arrived, and those that never will. */
export interface NotePictures {
  /** Pictures that have arrived, as `data:` addresses. */
  readonly urls: ReadonlyMap<AttachmentId, string>;
  /** Pictures the notes do not have (deleted, or never copied over). */
  readonly missing: ReadonlySet<AttachmentId>;
}
