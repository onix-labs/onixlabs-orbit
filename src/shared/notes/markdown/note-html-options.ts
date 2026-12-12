import type { Attachment } from '../attachment';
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
  /**
   * What an attached file is, for its chip (`[name](attachment:<id>)`). Without it (an export), a
   * file shows as its name only.
   */
  readonly describeAttachment?: ((id: AttachmentId) => Attachment | undefined) | undefined;
}
