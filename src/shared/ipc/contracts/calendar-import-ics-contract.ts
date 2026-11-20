import type { ImportIcsRequest } from '../../calendar/requests/import-ics-request';
import { importIcsRequestSchema } from '../../calendar/requests/import-ics-request-schema';
import type { ImportResult } from '../../calendar/requests/import-result';
import { importResultSchema } from '../../calendar/requests/import-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Imports an .ics file into a calendar.
 */
export const calendarImportIcsContract: InvokeContract<ImportIcsRequest, ImportResult> = {
  channel: IpcChannel.CalendarImportIcs,
  request: importIcsRequestSchema,
  response: importResultSchema,
};
