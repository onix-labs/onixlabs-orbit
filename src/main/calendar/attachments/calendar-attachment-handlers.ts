import type { EventAttachment } from '@shared/calendar/models/event-attachment';
import type { AttachmentRequest } from '@shared/calendar/requests/attachment-request';
import type { EventRequest } from '@shared/calendar/requests/event-request';
import type { OpenAttachmentResult } from '@shared/calendar/requests/open-attachment-result';
import { calendarListAttachmentsContract } from '@shared/ipc/contracts/calendar-list-attachments-contract';
import { calendarOpenAttachmentContract } from '@shared/ipc/contracts/calendar-open-attachment-contract';

import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { AttachmentSource } from './attachment-source';
import type { EventAttachmentOpener } from './event-attachment-opener';

/**
 * Answers windows asking for an event's attachments and to open one.
 */
export class CalendarAttachmentHandlers {
  public constructor(
    private readonly source: AttachmentSource,
    private readonly opener: EventAttachmentOpener,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(
      calendarListAttachmentsContract,
      async (request: EventRequest): Promise<ReadonlyArray<EventAttachment>> =>
        this.source.listAttachments(request.eventId),
    );
    registry.handle(calendarOpenAttachmentContract, async (request: AttachmentRequest): Promise<OpenAttachmentResult> =>
      this.opener.open(request.eventId, request.attachmentId, request.isConfirmed),
    );
  }
}
