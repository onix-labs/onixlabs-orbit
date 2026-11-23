import { printMailContract } from '@shared/ipc/contracts/print-mail-contract';
import { saveMailPdfContract } from '@shared/ipc/contracts/save-mail-pdf-contract';
import type { PrintRequest } from '@shared/mail/print-request';
import type { SavedAttachment } from '@shared/mail/saved-attachment';

import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { MailService } from '../mail-service';
import type { MailPrinter } from './mail-printer';

/**
 * Print and Save as PDF from the reading pane.
 */
export class MailPrintHandlers {
  public constructor(
    private readonly printer: MailPrinter,
    private readonly mail: MailService,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(printMailContract, async (request: PrintRequest): Promise<boolean> => {
      await this.printer.print(request.html);
      return true;
    });
    registry.handle(saveMailPdfContract, async (request: PrintRequest): Promise<SavedAttachment> =>
      this.mail.savePdf(request.title, await this.printer.toPdf(request.html)),
    );
  }
}
