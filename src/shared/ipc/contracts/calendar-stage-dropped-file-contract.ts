import type { StageDroppedFileRequest } from '../../calendar/files/stage-dropped-file-request';
import { stageDroppedFileRequestSchema } from '../../calendar/files/stage-dropped-file-request-schema';
import type { StagedEventFile } from '../../calendar/files/staged-event-file';
import { stagedEventFileSchema } from '../../calendar/files/staged-event-file-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Starts keeping a file dropped on the event window; its bytes follow, a piece at a time.
 */
export const calendarStageDroppedFileContract: InvokeContract<StageDroppedFileRequest, StagedEventFile> = {
  channel: IpcChannel.CalendarStageDroppedFile,
  request: stageDroppedFileRequestSchema,
  response: stagedEventFileSchema,
};
