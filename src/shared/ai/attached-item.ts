import type { AttachmentKind } from './attachment-kind';

/**
 * The item a question is about, as a window names it: which email, tab, note, event or to-do. The
 * main process reads the item itself, through its part's read action, so a window never supplies
 * what the model reads.
 */
export interface AttachedItem {
  readonly kind: AttachmentKind;
  /** The email's message id, the tab's id, the note's id, the event's id or the to-do's id. */
  readonly id: string;
  /** The email's account; `undefined` for anything else. */
  readonly accountId: string | undefined;
  /** What the chip shows: the subject, the page's title, the note's, event's or to-do's title. */
  readonly title: string;
  /** For one date of a repeating event: its original start. Absent for anything else. */
  readonly occurrenceStart?: string | undefined;
}
