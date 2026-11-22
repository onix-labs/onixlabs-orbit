import type { StageAttachmentRequest } from '@shared/mail/stage-attachment-request';
import type { StagedAttachment } from '@shared/mail/staged-attachment';
import type { StagedAttachmentId } from '@shared/mail/staged-attachment-id';

import { safeFileName } from '../attachments/safe-file-name';
import { MailAttachmentsTooLargeError } from '../errors/mail-attachments-too-large-error';
import { StagedAttachmentMissingError } from '../errors/staged-attachment-missing-error';
import type { OutgoingAttachment } from './outgoing-attachment';
import type { StagedFile } from './staged-file';

/** A plain `type/subtype` (RFC 6838 names), with nothing a header could be made of. */
const contentTypePattern: RegExp = /^[a-z0-9][a-z0-9!#$&^_.+-]{0,126}\/[a-z0-9][a-z0-9!#$&^_.+-]{0,126}$/i;
/** Files added and never sent are let go after a day. */
const keepMilliseconds: number = 24 * 60 * 60_000;
/** All the files waiting at once; beyond this, the user is asked to send or remove some first. */
const maximumWaitingBytes: number = 500 * 1024 * 1024;

/**
 * Keeps the files the user adds to messages, in memory, until they are sent or removed. A window
 * hands over bytes it read itself and gets back a random id; a message names its files only by
 * those ids, so a window can never make Orbit read or send a file the user didn't add.
 */
export class AttachmentStaging {
  private readonly files: Map<StagedAttachmentId, StagedFile> = new Map<StagedAttachmentId, StagedFile>();

  public constructor(
    private readonly createId: () => StagedAttachmentId,
    private readonly now: () => number,
  ) {}

  public stage(request: StageAttachmentRequest): StagedAttachment {
    this.forgetOld();
    if (this.waitingBytes() + request.bytes.byteLength > maximumWaitingBytes) {
      throw new MailAttachmentsTooLargeError('Too many files are waiting to be sent.');
    }
    const id: StagedAttachmentId = this.createId();
    const file: StagedFile = {
      name: safeFileName(request.name),
      contentType: contentTypePattern.test(request.contentType)
        ? request.contentType.toLowerCase()
        : 'application/octet-stream',
      // A copy, so nothing that holds the request's buffer can change what is sent.
      bytes: new Uint8Array(request.bytes),
      stagedAt: this.now(),
    };
    this.files.set(id, file);
    return { id, name: file.name, contentType: file.contentType, size: file.bytes.byteLength };
  }

  /**
   * The files a message names.
   * @param ids Their ids, in order.
   * @returns Returns them.
   * @throws StagedAttachmentMissingError when any is not waiting.
   */
  public resolve(ids: ReadonlyArray<StagedAttachmentId>): ReadonlyArray<OutgoingAttachment> {
    this.forgetOld();
    return ids.map((id: StagedAttachmentId): OutgoingAttachment => {
      const file: StagedFile | undefined = this.files.get(id);
      if (file === undefined) {
        throw new StagedAttachmentMissingError();
      }
      return { name: file.name, contentType: file.contentType, bytes: file.bytes };
    });
  }

  /** Lets go of files once their message is sent, or when the user removes them. */
  public release(ids: ReadonlyArray<StagedAttachmentId>): void {
    for (const id of ids) {
      this.files.delete(id);
    }
  }

  private waitingBytes(): number {
    let total: number = 0;
    for (const file of this.files.values()) {
      total += file.bytes.byteLength;
    }
    return total;
  }

  private forgetOld(): void {
    const cutoff: number = this.now() - keepMilliseconds;
    for (const [id, file] of this.files) {
      if (file.stagedAt < cutoff) {
        this.files.delete(id);
      }
    }
  }
}
