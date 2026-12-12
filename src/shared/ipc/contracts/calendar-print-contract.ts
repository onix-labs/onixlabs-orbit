import type { PrintCalendarRequest } from '../../calendar/requests/print-calendar-request';
import { printCalendarRequestSchema } from '../../calendar/requests/print-calendar-request-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Prints a view of the calendar through the system's print dialog (which also saves as PDF on the
 * Mac). Answers once the dialog has opened.
 */
export const calendarPrintContract: InvokeContract<PrintCalendarRequest, EmptyRequest> = {
  channel: IpcChannel.CalendarPrint,
  request: printCalendarRequestSchema,
  response: emptyRequestSchema,
};
