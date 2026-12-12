import { calendarPrintContract } from '@shared/ipc/contracts/calendar-print-contract';
import { calendarSavePdfContract } from '@shared/ipc/contracts/calendar-save-pdf-contract';
import type { IpcChannel } from '@shared/ipc/ipc-channel';
import type { PageChannel } from '@shared/ipc/page-channel';
import { beforeEach, describe, expect, it } from 'vitest';

import type { IpcInvocation } from '../../ipc/ipc-invocation';
import type { IpcListener } from '../../ipc/ipc-listener';
import { IpcMainPort } from '../../ipc/ipc-main-port';
import { IpcRegistry } from '../../ipc/ipc-registry';
import type { PageMessageListener } from '../../ipc/page-message-listener';
import type { PageQuestionListener } from '../../ipc/page-question-listener';
import { TrustedSenderPolicy } from '../../ipc/trusted-sender-policy';
import { createSilentLogger } from '../../testing/create-silent-logger';
import { CalendarPdfFiles } from './calendar-pdf-files';
import { CalendarPrinter } from './calendar-printer';
import { CalendarPrintHandlers } from './calendar-print-handlers';
import { pdfFileName } from './pdf-file-name';

const appWindow: IpcInvocation = { senderId: 1, senderUrl: 'app://orbit/', isTopFrame: true };

class MemoryIpcMainPort extends IpcMainPort {
  private readonly listeners: Map<IpcChannel, IpcListener> = new Map<IpcChannel, IpcListener>();

  public handle(channel: IpcChannel, listener: IpcListener): void {
    this.listeners.set(channel, listener);
  }

  public listen(_channel: PageChannel, _listener: PageMessageListener): void {
    // Printing listens to no web pages.
  }

  public answer(_channel: PageChannel, _listener: PageQuestionListener): void {
    // Printing answers no web pages.
  }

  public async invoke(channel: IpcChannel, payload: unknown): Promise<unknown> {
    const listener: IpcListener | undefined = this.listeners.get(channel);
    if (listener === undefined) {
      throw new Error(`Nothing handles ${channel}.`);
    }
    return listener(appWindow, payload);
  }
}

class RecordingPrinter extends CalendarPrinter {
  public readonly printed: Array<string> = [];

  public async print(html: string): Promise<void> {
    this.printed.push(html);
    await Promise.resolve();
  }

  public async toPdf(html: string): Promise<Uint8Array> {
    return Promise.resolve(new TextEncoder().encode(`PDF of ${html}`));
  }
}

class MemoryPdfFiles extends CalendarPdfFiles {
  public readonly saved: Map<string, string> = new Map<string, string>();
  public isCancelling: boolean = false;

  public async save(suggestedName: string, bytes: Uint8Array): Promise<string | undefined> {
    if (this.isCancelling) {
      return Promise.resolve(undefined);
    }
    this.saved.set(suggestedName, new TextDecoder().decode(bytes));
    return Promise.resolve(suggestedName);
  }
}

describe('CalendarPrintHandlers', (): void => {
  let port: MemoryIpcMainPort;
  let printer: RecordingPrinter;
  let files: MemoryPdfFiles;

  beforeEach((): void => {
    port = new MemoryIpcMainPort();
    printer = new RecordingPrinter();
    files = new MemoryPdfFiles();
    const registry: IpcRegistry = new IpcRegistry(port, new TrustedSenderPolicy(['app://orbit']), createSilentLogger());
    new CalendarPrintHandlers(printer, files).register(registry);
  });

  it('prints the document the window built', async (): Promise<void> => {
    await port.invoke(calendarPrintContract.channel, { html: '<p>Week</p>', title: 'Week' });

    expect(printer.printed).toEqual(['<p>Week</p>']);
  });

  it('saves a PDF named after the view', async (): Promise<void> => {
    const answer: unknown = await port.invoke(calendarSavePdfContract.channel, {
      html: '<p>November</p>',
      title: 'November 2026',
    });

    expect(answer).toEqual({ ok: true, value: { fileName: 'Calendar November 2026.pdf' } });
    expect(files.saved.get('Calendar November 2026.pdf')).toBe('PDF of <p>November</p>');
  });

  it('answers with no file when the user cancels', async (): Promise<void> => {
    files.isCancelling = true;

    const answer: unknown = await port.invoke(calendarSavePdfContract.channel, { html: '<p></p>', title: 'Day' });

    expect(answer).toEqual({ ok: true, value: {} });
  });

  it('keeps a file name free of separators and hidden marks', (): void => {
    expect(pdfFileName('16 – 22 Nov/Dec‮ 2026')).toBe('Calendar 16 – 22 Nov-Dec 2026.pdf');
    expect(pdfFileName('  ')).toBe('Calendar.pdf');
  });
});
