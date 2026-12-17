import type { AppendStagedFileRequest } from '@shared/calendar/files/append-staged-file-request';
import type { ChosenEventFiles } from '@shared/calendar/files/chosen-event-files';
import type { ReleaseStagedFilesRequest } from '@shared/calendar/files/release-staged-files-request';
import type { SaveAttachmentRequest } from '@shared/calendar/files/save-attachment-request';
import type { SaveAttachmentResult } from '@shared/calendar/files/save-attachment-result';
import type { StageDroppedFileRequest } from '@shared/calendar/files/stage-dropped-file-request';
import type { StagedEventFile } from '@shared/calendar/files/staged-event-file';
import type { EventAttachment } from '@shared/calendar/models/event-attachment';
import type { AttachmentRequest } from '@shared/calendar/requests/attachment-request';
import type { EventRequest } from '@shared/calendar/requests/event-request';
import type { OpenAttachmentResult } from '@shared/calendar/requests/open-attachment-result';
import { calendarAppendStagedFileContract } from '@shared/ipc/contracts/calendar-append-staged-file-contract';
import { calendarChooseEventFilesContract } from '@shared/ipc/contracts/calendar-choose-event-files-contract';
import { calendarListAttachmentsContract } from '@shared/ipc/contracts/calendar-list-attachments-contract';
import { calendarOpenAttachmentContract } from '@shared/ipc/contracts/calendar-open-attachment-contract';
import { calendarReleaseStagedFilesContract } from '@shared/ipc/contracts/calendar-release-staged-files-contract';
import { calendarSaveAttachmentContract } from '@shared/ipc/contracts/calendar-save-attachment-contract';
import { calendarStageDroppedFileContract } from '@shared/ipc/contracts/calendar-stage-dropped-file-contract';

import type { IpcInvocation } from '../../ipc/ipc-invocation';
import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { SaveLocationPicker } from '../../mail/attachments/save-location-picker';
import type { AttachmentChooser } from '../../notes/attachments/attachment-chooser';
import type { AttachmentSource } from './attachment-source';
import type { EventAttachmentOpener } from './event-attachment-opener';
import type { EventFileStaging } from './event-file-staging';

/** The most files one trip to the file chooser adds. */
const mostChosen: number = 20;

/**
 * Answers windows asking for an event's attachments: listing them, opening one, saving a copy, and
 * keeping the files the user adds to an Outlook event until it is saved. Chosen files are picked
 * in the main process's own file chooser, so no path ever comes from a window.
 */
export class CalendarAttachmentHandlers {
  public constructor(
    private readonly source: AttachmentSource,
    private readonly opener: EventAttachmentOpener,
    private readonly staging: EventFileStaging,
    private readonly chooser: AttachmentChooser,
    private readonly picker: SaveLocationPicker,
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
    registry.handle(
      calendarSaveAttachmentContract,
      async (request: SaveAttachmentRequest, sender: IpcInvocation): Promise<SaveAttachmentResult> =>
        this.opener.saveCopy(request.eventId, request.attachmentId, this.picker, sender.senderId),
    );
    registry.handle(
      calendarChooseEventFilesContract,
      async (_request: undefined, sender: IpcInvocation): Promise<ChosenEventFiles> => this.choose(sender.senderId),
    );
    registry.handle(
      calendarStageDroppedFileContract,
      async (request: StageDroppedFileRequest): Promise<StagedEventFile> => this.staging.begin(request),
    );
    registry.handle(calendarAppendStagedFileContract, async (request: AppendStagedFileRequest): Promise<undefined> => {
      await this.staging.append(request.id, request.bytes);
      return undefined;
    });
    registry.handle(
      calendarReleaseStagedFilesContract,
      async (request: ReleaseStagedFilesRequest): Promise<undefined> => {
        await this.staging.release(request.ids);
        return undefined;
      },
    );
  }

  // Files too large (or folders) are left out, and named so the window can say why.
  private async choose(senderId: number): Promise<ChosenEventFiles> {
    const paths: ReadonlyArray<string> = (await this.chooser.choose(senderId)).slice(0, mostChosen);
    const files: Array<StagedEventFile> = [];
    const refused: Array<string> = [];
    for (const path of paths) {
      const kept: StagedEventFile | undefined = await this.staging.addCopy(path);
      if (kept === undefined) {
        refused.push(path.split(/[\\/]/).pop() ?? '');
      } else {
        files.push(kept);
      }
    }
    return { files, refused };
  }
}
