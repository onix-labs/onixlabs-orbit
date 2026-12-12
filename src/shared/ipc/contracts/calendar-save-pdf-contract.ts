import type { PrintCalendarRequest } from '../../calendar/requests/print-calendar-request';
import { printCalendarRequestSchema } from '../../calendar/requests/print-calendar-request-schema';
import type { SavedPdfResult } from '../../calendar/requests/saved-pdf-result';
import { savedPdfResultSchema } from '../../calendar/requests/saved-pdf-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Keeps a view of the calendar as a PDF wherever the user chooses in a save dialog.
 */
export const calendarSavePdfContract: InvokeContract<PrintCalendarRequest, SavedPdfResult> = {
  channel: IpcChannel.CalendarSavePdf,
  request: printCalendarRequestSchema,
  response: savedPdfResultSchema,
};
