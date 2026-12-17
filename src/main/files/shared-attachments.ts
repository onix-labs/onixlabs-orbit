import type { Attachment } from '@shared/notes/attachment';
import type { AttachmentId } from '@shared/notes/attachment-id';
import type { OpenNoteAttachmentResult } from '@shared/notes/open-note-attachment-result';

/**
 * The one store of attached files, which the notes part owns (`notes/attachments` under the
 * user's data, named by content) and lends to other parts through {@link AttachmentsSlot}. Its
 * clean-up counts what notes and to-dos refer to, so a file in use anywhere is never deleted, and
 * backups cover every attached file by copying that one folder.
 */
export abstract class SharedAttachments {
  /**
   * Shows the file chooser over the window that asked and keeps what the user picks. Files too
   * large, or folders, are left out; only when none could be kept does it throw why.
   * @param senderId The asking window's `webContents` id.
   */
  public abstract choose(senderId: number): Promise<ReadonlyArray<Attachment>>;

  /** Keeps a file from bytes a window read (a drop). */
  public abstract addBytes(fileName: string, bytes: Uint8Array): Promise<Attachment>;

  /**
   * Opens a copy, marked as downloaded, in its default app, unless it carries a risk the user has
   * not yet confirmed.
   */
  public abstract open(id: AttachmentId, isConfirmed: boolean): Promise<OpenNoteAttachmentResult>;

  /**
   * Saves a copy where the user chooses, in the save dialog over the window that asked.
   * @returns Returns `false` when the user cancels.
   */
  public abstract saveAs(id: AttachmentId, suggestedName: string, senderId: number): Promise<boolean>;

  /** Deletes the files nothing refers to any more. Answers how many went. */
  public abstract removeUnused(): Promise<number>;
}
