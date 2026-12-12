import type { AttachmentKind } from './attachment-kind';

/**
 * The item a question is about, as a window names it: which email, tab or note. The main process
 * reads the item itself, through its part's read action, so a window never supplies what the model
 * reads.
 */
export interface AttachedItem {
  readonly kind: AttachmentKind;
  /** The email's message id, the tab's id or the note's id. */
  readonly id: string;
  /** The email's account; `undefined` for anything else. */
  readonly accountId: string | undefined;
  /** What the chip shows: the subject, the page's title or the note's title. */
  readonly title: string;
}
