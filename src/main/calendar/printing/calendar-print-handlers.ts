import type { PrintCalendarRequest } from '@shared/calendar/requests/print-calendar-request';
import type { SavedPdfResult } from '@shared/calendar/requests/saved-pdf-result';
import { calendarPrintContract } from '@shared/ipc/contracts/calendar-print-contract';
import { calendarSavePdfContract } from '@shared/ipc/contracts/calendar-save-pdf-contract';

import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { CalendarPdfFiles } from './calendar-pdf-files';
import type { CalendarPrinter } from './calendar-printer';
import { pdfFileName } from './pdf-file-name';

/**
 * Print and Save as PDF for the calendar's views.
 */
export class CalendarPrintHandlers {
  public constructor(
    private readonly printer: CalendarPrinter,
    private readonly files: CalendarPdfFiles,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(calendarPrintContract, async (request: PrintCalendarRequest): Promise<undefined> => {
      await this.printer.print(request.html);
      return undefined;
    });
    registry.handle(calendarSavePdfContract, async (request: PrintCalendarRequest): Promise<SavedPdfResult> => {
      const bytes: Uint8Array = await this.printer.toPdf(request.html);
      return { fileName: await this.files.save(pdfFileName(request.title), bytes) };
    });
  }
}
