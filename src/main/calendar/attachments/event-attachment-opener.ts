import { join } from 'node:path';

import type { SaveAttachmentResult } from '@shared/calendar/files/save-attachment-result';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { EventAttachment } from '@shared/calendar/models/event-attachment';
import { EventAttachmentRisk } from '@shared/calendar/models/event-attachment-risk';
import type { OpenAttachmentResult } from '@shared/calendar/requests/open-attachment-result';
import { startsWithPdf } from '@shared/files/starts-with-pdf';

import { AttachmentRisk } from '../../files/attachment-risk';
import type { AttachmentViewer } from '../../files/attachment-viewer';
import type { FileOpener } from '../../files/file-opener';
import { riskOfAttachment } from '../../files/risk-of-attachment';
import type { SaveLocationPicker } from '../../mail/attachments/save-location-picker';
import { safeFileName } from '../../mail/attachments/safe-file-name';
import type { FileQuarantine } from '../../security/file-quarantine';
import type { AttachmentSource } from './attachment-source';

/** The largest attachment Orbit opens: larger ones are refused before they are fetched. */
export const largestAttachment: number = 25 * 1024 * 1024;

const reserved: RegExp = /^(con|prn|aux|nul|com\d|lpt\d)$/i;

function safeName(name: string): string {
  const clean: string = name
    .replace(/[/\\:*?"<>|\u0000-\u001f\u007f]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/^[\s.]+|[\s.]+$/g, '')
    .slice(0, 120)
    .trim();
  return clean === '' ? 'Attachment' : reserved.test(clean) ? `_${clean}` : clean;
}

/**
 * Opens a file attached to an event. It is judged by its content, not its name: a program or
 * script (by content, name or type) is never opened, even if the user asks again; a file whose
 * content isn't what its name says opens only once the user confirms; anything over 25 MB is
 * refused. A PDF shows in Orbit's sandboxed PDF window, which runs no script from it; anything
 * else opens in its default app from a copy in a folder of Orbit's own, marked as from the
 * internet so the system checks it as it would a download.
 */
export class EventAttachmentOpener {
  public constructor(
    private readonly source: AttachmentSource,
    private readonly viewer: AttachmentViewer,
    private readonly opener: FileOpener,
    private readonly quarantine: FileQuarantine,
    private readonly write: (path: string, data: Uint8Array) => Promise<void>,
  ) {}

  /**
   * @param eventId The event.
   * @param attachmentId The file.
   * @param isConfirmed Whether the user agreed to open a file whose name and content disagree.
   * @returns Returns whether it opened, and why not when it didn't.
   */
  public async open(
    eventId: CalendarEventId,
    attachmentId: string,
    isConfirmed: boolean,
  ): Promise<OpenAttachmentResult> {
    const attachment: EventAttachment | undefined = (await this.source.listAttachments(eventId)).find(
      (item: EventAttachment): boolean => item.id === attachmentId,
    );
    if (attachment === undefined || attachment.url !== undefined) {
      throw new Error('That attachment can’t be opened here.');
    }
    if (attachment.size > largestAttachment) {
      return { isOpened: false, risk: EventAttachmentRisk.TooLarge };
    }
    const bytes: Uint8Array | undefined = await this.source.fetchAttachment(eventId, attachmentId);
    if (bytes === undefined) {
      throw new Error('That attachment could not be fetched.');
    }
    if (bytes.byteLength > largestAttachment) {
      return { isOpened: false, risk: EventAttachmentRisk.TooLarge };
    }
    const found: AttachmentRisk | undefined = riskOfAttachment(attachment.name, attachment.contentType, bytes);
    if (found === AttachmentRisk.Dangerous) {
      return { isOpened: false, risk: EventAttachmentRisk.Dangerous };
    }
    if (found === AttachmentRisk.Mismatch && !isConfirmed) {
      return { isOpened: false, risk: EventAttachmentRisk.Mismatch };
    }
    const path: string = join(await this.viewer.newFolder(), safeName(attachment.name));
    await this.write(path, bytes);
    await this.quarantine.mark(path);
    if (startsWithPdf(bytes)) {
      await this.viewer.showPdf(path, attachment.name);
    } else {
      await this.opener.open(path);
    }
    return found === undefined ? { isOpened: true } : { isOpened: true, risk: EventAttachmentRisk.Mismatch };
  }

  /**
   * Saves a copy where the user chooses (starting in Downloads), marked as from the internet as a
   * download is, so the system checks it before anything in it runs. Nothing is opened.
   * @param eventId The event.
   * @param attachmentId The file.
   * @param picker Asks the user where.
   * @param senderId The window that asked, to show the save dialog over it.
   * @returns Returns whether it was saved; not when the user cancelled or it is too large.
   */
  public async saveCopy(
    eventId: CalendarEventId,
    attachmentId: string,
    picker: SaveLocationPicker,
    senderId: number,
  ): Promise<SaveAttachmentResult> {
    const attachment: EventAttachment | undefined = (await this.source.listAttachments(eventId)).find(
      (item: EventAttachment): boolean => item.id === attachmentId,
    );
    if (attachment === undefined || attachment.url !== undefined) {
      throw new Error('That attachment can’t be saved here.');
    }
    if (attachment.size > largestAttachment) {
      return { isSaved: false, isTooLarge: true };
    }
    const path: string | undefined = await picker.pick(safeFileName(attachment.name), senderId);
    if (path === undefined) {
      return { isSaved: false };
    }
    const bytes: Uint8Array | undefined = await this.source.fetchAttachment(eventId, attachmentId);
    if (bytes === undefined) {
      throw new Error('That attachment could not be fetched.');
    }
    if (bytes.byteLength > largestAttachment) {
      return { isSaved: false, isTooLarge: true };
    }
    await this.write(path, bytes);
    await this.quarantine.mark(path);
    return { isSaved: true };
  }
}
