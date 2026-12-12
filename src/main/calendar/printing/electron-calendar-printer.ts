import { BrowserWindow, type Event } from 'electron';

import { CalendarPrinter } from './calendar-printer';

/**
 * {@link CalendarPrinter} through a hidden window that may run no script, open no window and go
 * nowhere: it only lays out the document for printing, as mail's printer does. It is not one of
 * Orbit's windows (no preload, no Orbit page), so it is made here rather than by `WindowFactory`.
 */
export class ElectronCalendarPrinter extends CalendarPrinter {
  public async print(html: string): Promise<void> {
    const window: BrowserWindow = await this.load(html);
    window.webContents.print({}, (): void => {
      window.destroy();
    });
  }

  public async toPdf(html: string): Promise<Uint8Array> {
    const window: BrowserWindow = await this.load(html);
    try {
      return await window.webContents.printToPDF({ printBackground: true });
    } finally {
      window.destroy();
    }
  }

  private async load(html: string): Promise<BrowserWindow> {
    const window: BrowserWindow = new BrowserWindow({
      show: false,
      webPreferences: {
        javascript: false,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        webSecurity: true,
        spellcheck: false,
      },
    });
    window.webContents.setWindowOpenHandler((): { action: 'deny' } => ({ action: 'deny' }));
    window.webContents.on('will-navigate', (event: Event): void => {
      event.preventDefault();
    });
    await window.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
    return window;
  }
}
