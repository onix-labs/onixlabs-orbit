import { BrowserWindow, type Event } from 'electron';

import { MailPrinter } from './mail-printer';

/**
 * {@link MailPrinter} through a hidden window that may run no script, open no window and go
 * nowhere: it only lays out the sanitised document (whose own policy loads nothing remote unless
 * the user allowed it) for printing.
 */
export class ElectronMailPrinter extends MailPrinter {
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
