import { previewMailAttachmentContract } from '@shared/ipc/contracts/preview-mail-attachment-contract';
import { prepareMailAttachmentDragContract } from '@shared/ipc/contracts/prepare-mail-attachment-drag-contract';
import { dragMailAttachmentContract } from '@shared/ipc/contracts/drag-mail-attachment-contract';
import type { AttachmentPreview } from '@shared/mail/attachment-preview';
import { cancelMailAttachmentContract } from '@shared/ipc/contracts/cancel-mail-attachment-contract';
import { mailAttachmentProgressContract } from '@shared/ipc/contracts/mail-attachment-progress-contract';
import { openMailAttachmentContract } from '@shared/ipc/contracts/open-mail-attachment-contract';
import { saveAllMailAttachmentsContract } from '@shared/ipc/contracts/save-all-mail-attachments-contract';
import { saveMailAttachmentAsContract } from '@shared/ipc/contracts/save-mail-attachment-as-contract';
import { saveMailAttachmentContract } from '@shared/ipc/contracts/save-mail-attachment-contract';
import type { AttachmentRequest } from '@shared/mail/attachment-request';
import type { MessageRef } from '@shared/mail/message-ref';
import type { OpenAttachmentRequest } from '@shared/mail/open-attachment-request';
import type { OpenAttachmentResult } from '@shared/mail/open-attachment-result';
import type { SaveAsResult } from '@shared/mail/save-as-result';
import type { SavedAttachment } from '@shared/mail/saved-attachment';
import type { SavedAttachments } from '@shared/mail/saved-attachments';
import type { TransferRef } from '@shared/mail/transfer-ref';
import { basename } from 'node:path';

import type { EventPublisher } from '../../ipc/event-publisher';
import type { IpcInvocation } from '../../ipc/ipc-invocation';
import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { MailService } from '../mail-service';
import type { AttachmentTransfers } from './attachment-transfers';
import { safeFileName } from './safe-file-name';
import type { SaveLocationPicker } from './save-location-picker';
import type { TransferProgress } from './transfer-progress';

/** Progress is told no more often than this. */
const progressEveryMilliseconds: number = 200;

/**
 * Saving, Save All, Save As and opening attachments, each fetched a piece at a time with its
 * progress told to the window that asked, and cancellable from there.
 */
export class MailAttachmentHandlers {
  public constructor(
    private readonly mail: MailService,
    private readonly transfers: AttachmentTransfers,
    private readonly picker: SaveLocationPicker,
    private readonly events: EventPublisher,
    private readonly now: () => number,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(
      saveMailAttachmentContract,
      async (request: AttachmentRequest, invocation: IpcInvocation): Promise<SavedAttachment> =>
        this.tracked(request, invocation, async (progress: TransferProgress, signal: AbortSignal) =>
          this.mail.saveAttachment(request, progress, signal),
        ),
    );
    registry.handle(saveAllMailAttachmentsContract, async (ref: MessageRef): Promise<SavedAttachments> =>
      this.mail.saveAllAttachments(ref),
    );
    registry.handle(
      saveMailAttachmentAsContract,
      async (request: AttachmentRequest, invocation: IpcInvocation): Promise<SaveAsResult> =>
        this.saveAs(request, invocation),
    );
    registry.handle(
      openMailAttachmentContract,
      async (request: OpenAttachmentRequest, invocation: IpcInvocation): Promise<OpenAttachmentResult> =>
        this.tracked(request.attachment, invocation, async (progress: TransferProgress, signal: AbortSignal) =>
          this.mail.openAttachment(request, progress, signal),
        ),
    );
    registry.handle(previewMailAttachmentContract, async (request: AttachmentRequest): Promise<AttachmentPreview> =>
      this.mail.previewAttachment(request),
    );
    registry.handle(prepareMailAttachmentDragContract, async (request: AttachmentRequest): Promise<boolean> => {
      await this.mail.prepareDrag(request);
      return true;
    });
    registry.handle(
      dragMailAttachmentContract,
      async (request: AttachmentRequest, invocation: IpcInvocation): Promise<boolean> =>
        this.mail.dragAttachment(request, invocation.senderId),
    );
    registry.handle(cancelMailAttachmentContract, async (transfer: TransferRef): Promise<boolean> =>
      Promise.resolve(this.transfers.cancel(transfer.transferId)),
    );
  }

  private async saveAs(request: AttachmentRequest, invocation: IpcInvocation): Promise<SaveAsResult> {
    const name: string = await this.mail.attachmentName(request);
    const path: string | undefined = await this.picker.pick(safeFileName(name), invocation.senderId);
    if (path === undefined) {
      return { isSaved: false, fileName: '' };
    }
    await this.tracked(request, invocation, async (progress: TransferProgress, signal: AbortSignal) =>
      this.mail.saveAttachmentTo(request, path, progress, signal),
    );
    return { isSaved: true, fileName: basename(path) };
  }

  // Runs a fetch the window can follow and cancel by the id it gave.
  private async tracked<TResult>(
    request: AttachmentRequest,
    invocation: IpcInvocation,
    run: (progress: TransferProgress, signal: AbortSignal) => Promise<TResult>,
  ): Promise<TResult> {
    const transferId: string | undefined = request.transferId;
    const signal: AbortSignal = this.transfers.begin(transferId);
    let toldAt: number = 0;
    const progress: TransferProgress = (received: number, total: number): void => {
      if (transferId === undefined || this.now() - toldAt < progressEveryMilliseconds) {
        return;
      }
      toldAt = this.now();
      this.events.publishTo(mailAttachmentProgressContract, invocation.senderId, {
        transferId,
        received,
        total: Math.max(0, Math.round(total)),
      });
    };
    try {
      return await run(progress, signal);
    } finally {
      this.transfers.end(transferId);
    }
  }
}
