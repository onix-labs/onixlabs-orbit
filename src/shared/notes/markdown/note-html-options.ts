import type { AttachmentId } from '../attachment-id';

/**
 * How {@link NoteMarkdown} renders a note.
 */
export interface NoteHtmlOptions {
  /**
   * Whether HTML written into the note passes through. Only when a sanitizer runs over the result
   * (DOMPurify in the window); otherwise it is shown as text.
   */
  readonly allowHtml: boolean;
  /** The address to show an attachment from, or `undefined` while it is not available. */
  readonly resolveAttachment: (id: AttachmentId) => string | undefined;
}
