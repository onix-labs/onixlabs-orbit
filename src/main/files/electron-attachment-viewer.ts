import { app, BrowserWindow, type Event, nativeImage, webContents, type WebContents } from 'electron';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { AttachmentViewer } from './attachment-viewer';

/** The picture shown under the pointer while a file is dragged out: a small page. */
const dragIcon: string =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAKklEQVR4nGP8//8/AymAiYFEMGoBEYCxsfG/v78/w2gYjYbRaBhRMIoGIgAAFNsIEcf3S5YAAAAASUVORK5CYII=';

/**
 * {@link AttachmentViewer} with Electron: PDFs in a sandboxed window that goes nowhere and opens
 * nothing, files dragged out with the window's own drag, and temporary folders removed as Orbit quits.
 */
export class ElectronAttachmentViewer extends AttachmentViewer {
  private readonly folders: Array<string> = [];

  public constructor() {
    super();
    app.once('will-quit', (): void => {
      for (const folder of this.folders) {
        void rm(folder, { recursive: true, force: true });
      }
    });
  }

  public async showPdf(path: string, title: string): Promise<void> {
    const window: BrowserWindow = new BrowserWindow({
      title,
      width: 820,
      height: 1000,
      webPreferences: { plugins: true, sandbox: true, contextIsolation: true, nodeIntegration: false },
    });
    window.webContents.setWindowOpenHandler((): { action: 'deny' } => ({ action: 'deny' }));
    window.webContents.on('will-navigate', (event: Event): void => {
      event.preventDefault();
    });
    await window.loadURL(pathToFileURL(path).toString());
  }

  public startDrag(path: string, senderId: number): void {
    const sender: WebContents | undefined = webContents.fromId(senderId);
    sender?.startDrag({ file: path, icon: nativeImage.createFromDataURL(dragIcon) });
  }

  public async newFolder(): Promise<string> {
    const folder: string = await mkdtemp(join(app.getPath('temp'), 'orbit-attachment-'));
    this.folders.push(folder);
    return folder;
  }
}
