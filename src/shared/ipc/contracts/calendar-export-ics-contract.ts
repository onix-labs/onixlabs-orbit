import type { CalendarRequest } from '../../calendar/requests/calendar-request';
import { calendarRequestSchema } from '../../calendar/requests/calendar-request-schema';
import type { ExportResult } from '../../calendar/requests/export-result';
import { exportResultSchema } from '../../calendar/requests/export-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Writes a calendar out as an .ics file.
 */
export const calendarExportIcsContract: InvokeContract<CalendarRequest, ExportResult> = {
  channel: IpcChannel.CalendarExportIcs,
  request: calendarRequestSchema,
  response: exportResultSchema,
};
