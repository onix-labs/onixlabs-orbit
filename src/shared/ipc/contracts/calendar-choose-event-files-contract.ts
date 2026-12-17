import type { ChosenEventFiles } from '../../calendar/files/chosen-event-files';
import { chosenEventFilesSchema } from '../../calendar/files/chosen-event-files-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Asks the user for files to add to an event (the main process shows the file chooser and keeps
 * a copy of each) and answers those kept: none when the user cancels.
 */
export const calendarChooseEventFilesContract: InvokeContract<EmptyRequest, ChosenEventFiles> = {
  channel: IpcChannel.CalendarChooseEventFiles,
  request: emptyRequestSchema,
  response: chosenEventFilesSchema,
};
