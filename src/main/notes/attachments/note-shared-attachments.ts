import type { Attachment } from '@shared/notes/attachment';
import type { AttachmentId } from '@shared/notes/attachment-id';
import type { OpenNoteAttachmentResult } from '@shared/notes/open-note-attachment-result';

import { SharedAttachments } from '../../files/shared-attachments';
import type { FileQuarantine } from '../../security/file-quarantine';
import { safeFileName } from '../export/safe-file-name';
import type { NoteFiles } from '../files/note-files';
import { NotesError } from '../notes-error';
import type { AttachmentChooser } from './attachment-chooser';
import type { AttachmentOpener } from './attachment-opener';
import type { AttachmentSavePicker } from './attachment-save-picker';
import type { AttachmentStore } from './attachment-store';

/** The most files one trip to the file chooser attaches. */
const mostChosen: number = 20;

/**
 * The notes' {@link AttachmentStore}, lent to the other parts as {@link SharedAttachments}: the
 * file chooser, keeping dropped bytes, opening (through {@link AttachmentOpener}, which judges the
 * risk and marks the copy as downloaded), saving a copy and tidying up.
 */
export class NoteSharedAttachments extends SharedAttachments {
  public constructor(
    private readonly attachments: AttachmentStore,
    private readonly opener: AttachmentOpener,
    private readonly chooser: AttachmentChooser,
    private readonly savePicker: AttachmentSavePicker,
    private readonly files: NoteFiles,
    private readonly quarantine: FileQuarantine,
  ) {
    super();
  }

  // Files too large (or folders) are left out; only when none could be kept does the window hear why.
  public async choose(senderId: number): Promise<ReadonlyArray<Attachment>> {
    const paths: ReadonlyArray<string> = (await this.chooser.choose(senderId)).slice(0, mostChosen);
    const kept: Array<Attachment> = [];
    let refused: NotesError | undefined = undefined;
    for (const path of paths) {
      try {
        kept.push(await this.attachments.attachFile(path));
      } catch (error: unknown) {
        if (!(error instanceof NotesError)) {
          throw error;
        }
        refused = error;
      }
    }
    if (kept.length === 0 && refused !== undefined) {
      throw refused;
    }
    return kept;
  }

  public async addBytes(fileName: string, bytes: Uint8Array): Promise<Attachment> {
    return this.attachments.addBytes(fileName, bytes);
  }

  public async open(id: AttachmentId, isConfirmed: boolean): Promise<OpenNoteAttachmentResult> {
    return this.opener.open(id, isConfirmed);
  }

  public async saveAs(id: AttachmentId, suggestedName: string, senderId: number): Promise<boolean> {
    const bytes: Uint8Array | undefined = await this.attachments.bytesOf(id);
    if (bytes === undefined) {
      throw new NotesError('That attachment is no longer kept.');
    }
    const path: string | undefined = await this.savePicker.pick(safeFileName(suggestedName), senderId);
    if (path === undefined) {
      return false;
    }
    await this.files.write(path, bytes);
    await this.quarantine.mark(path);
    return true;
  }

  public async removeUnused(): Promise<number> {
    return this.attachments.removeUnused();
  }
}
