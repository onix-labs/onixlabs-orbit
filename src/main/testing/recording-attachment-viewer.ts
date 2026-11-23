import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { AttachmentViewer } from '../mail/attachments/attachment-viewer';

/**
 * {@link AttachmentViewer} that keeps the PDFs it was asked to show and the files dragged out.
 */
export class RecordingAttachmentViewer extends AttachmentViewer {
  public readonly pdfs: Array<string> = [];
  public readonly dragged: Array<[string, number]> = [];

  public async showPdf(path: string, _title: string): Promise<void> {
    this.pdfs.push(path);
    return Promise.resolve();
  }

  public startDrag(path: string, senderId: number): void {
    this.dragged.push([path, senderId]);
  }

  public async newFolder(): Promise<string> {
    return mkdtemp(join(tmpdir(), 'orbit-viewer-'));
  }
}
