import { join } from 'node:path';

import { BrowserWindow, type Event } from 'electron';

import type { NoteFiles } from '../files/note-files';
import { NotePrinter } from './note-printer';

/**
 * {@link NotePrinter} through a hidden window that may run no script, open no window and go
 * nowhere: it only lays out the note's page, whose own policy loads nothing but the pictures inside
 * it. The page is written to a throwaway file first, as a note with pictures can be longer than
 * Chromium takes in a `data:` address, and the file is removed as soon as it has loaded.
 */
export class ElectronNotePrinter extends NotePrinter {
  public constructor(
    private readonly files: NoteFiles,
    private readonly scratchFolder: string,
  ) {
    super();
  }

  public async print(html: string): Promise<void> {
    const window: BrowserWindow = await this.load(html);
    window.webContents.print({}, (): void => {
      window.destroy();
    });
  }

  public async toPdf(html: string): Promise<Uint8Array> {
    const window: BrowserWindow = await this.load(html);
    try {
      return new Uint8Array(await window.webContents.printToPDF({ printBackground: true }));
    } finally {
      window.destroy();
    }
  }

  private async load(html: string): Promise<BrowserWindow> {
    const folder: string = await this.files.makeTemporaryFolder(this.scratchFolder, 'print-');
    const page: string = join(folder, 'note.html');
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
    try {
      await this.files.write(page, html);
      await window.loadFile(page);
      return window;
    } catch (error: unknown) {
      window.destroy();
      throw error;
    } finally {
      await this.files.remove(folder);
    }
  }
}
