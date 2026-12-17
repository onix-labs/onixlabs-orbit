import { addFileAttachmentContract } from '@shared/ipc/contracts/add-file-attachment-contract';
import { attachmentUsageContract } from '@shared/ipc/contracts/attachment-usage-contract';
import { chooseAttachmentsContract } from '@shared/ipc/contracts/choose-attachments-contract';
import { getAttachmentContract } from '@shared/ipc/contracts/get-attachment-contract';
import { openNoteAttachmentContract } from '@shared/ipc/contracts/open-note-attachment-contract';
import { previewNoteAttachmentContract } from '@shared/ipc/contracts/preview-note-attachment-contract';
import { readNotePdfContract } from '@shared/ipc/contracts/read-note-pdf-contract';
import type { AddFileAttachmentRequest } from '@shared/notes/add-file-attachment-request';
import type { Attachment } from '@shared/notes/attachment';
import type { AttachmentRequest } from '@shared/notes/attachment-request';
import type { AttachmentUsage } from '@shared/notes/attachment-usage';
import type { NotePdf } from '@shared/notes/note-pdf';
import type { OpenNoteAttachmentRequest } from '@shared/notes/open-note-attachment-request';
import type { OpenNoteAttachmentResult } from '@shared/notes/open-note-attachment-result';

import type { IpcInvocation } from '../../ipc/ipc-invocation';
import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { SharedAttachments } from '../../files/shared-attachments';
import type { AttachmentOpener } from './attachment-opener';
import type { AttachmentStore } from './attachment-store';

/**
 * Answers the windows' requests about notes' files: attaching them (dropped, or chosen in the file
 * chooser, which the main process shows and reads so no path comes from a window), describing
 * one for its chip, opening or previewing one, reading a PDF for the note to draw, and the room they all take.
 */
export class AttachmentHandlers {
  public constructor(
    private readonly attachments: AttachmentStore,
    private readonly opener: AttachmentOpener,
    private readonly shared: SharedAttachments,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(addFileAttachmentContract, async (request: AddFileAttachmentRequest): Promise<Attachment> =>
      this.attachments.addBytes(request.fileName, request.bytes),
    );
    registry.handle(
      chooseAttachmentsContract,
      async (_request: undefined, sender: IpcInvocation): Promise<ReadonlyArray<Attachment>> =>
        this.shared.choose(sender.senderId),
    );
    registry.handle(getAttachmentContract, async (request: AttachmentRequest): Promise<Attachment | undefined> =>
      this.attachments.get(request.id),
    );
    registry.handle(
      openNoteAttachmentContract,
      async (request: OpenNoteAttachmentRequest): Promise<OpenNoteAttachmentResult> =>
        this.opener.open(request.id, request.isConfirmed),
    );
    registry.handle(previewNoteAttachmentContract, async (request: AttachmentRequest): Promise<boolean> =>
      this.opener.preview(request.id),
    );
    registry.handle(readNotePdfContract, async (request: AttachmentRequest): Promise<NotePdf> =>
      this.opener.readPdf(request.id),
    );
    registry.handle(attachmentUsageContract, async (): Promise<AttachmentUsage> => this.attachments.usage());
  }
}
