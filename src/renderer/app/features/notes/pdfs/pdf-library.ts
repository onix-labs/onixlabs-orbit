import { Injectable } from '@angular/core';
import type { AttachmentId } from '@shared/notes/attachment-id';
import type { NotePdf } from '@shared/notes/note-pdf';
import { NotePdfStatus } from '@shared/notes/note-pdf-status';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import { NoteAttachments } from '../services/note-attachments';
import type { NotePdfs } from './note-pdfs';
import type { PdfDocument } from './pdf-document';
import { PdfEngine } from './pdf-engine';
import type { PdfEntry } from './pdf-entry';
import type { PdfOpening } from './pdf-opening';

/** How many PDFs no box shows any more stay open, so scrolling back or switching views is quick. */
const keptIdle: number = 3;

/**
 * The PDFs notes draw in place, read from the main process and opened once each however many
 * boxes show them. A PDF no box shows is kept a while, then let go, so a note full of PDFs does
 * not hold them all in memory.
 */
@Injectable({ providedIn: 'root' })
export class PdfLibrary implements NotePdfs {
  private readonly entries: Map<AttachmentId, PdfEntry> = new Map<AttachmentId, PdfEntry>();
  /** PDFs no box shows, the longest unseen first. */
  private readonly idle: Array<AttachmentId> = [];

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly engine: PdfEngine,
    private readonly attachments: NoteAttachments,
  ) {}

  public async open(id: AttachmentId): Promise<PdfOpening> {
    let entry: PdfEntry | undefined = this.entries.get(id);
    if (entry === undefined) {
      entry = { opening: this.read(id), users: 0 };
      this.entries.set(id, entry);
    }
    entry.users++;
    this.forgetIdle(id);
    return entry.opening;
  }

  public close(id: AttachmentId): void {
    const entry: PdfEntry | undefined = this.entries.get(id);
    if (entry === undefined || entry.users === 0) {
      return;
    }
    entry.users--;
    if (entry.users > 0) {
      return;
    }
    this.idle.push(id);
    while (this.idle.length > keptIdle) {
      const oldest: AttachmentId | undefined = this.idle.shift();
      if (oldest !== undefined) {
        void this.letGo(oldest);
      }
    }
  }

  public showFullSize(id: AttachmentId): void {
    // The attachments service says itself when the file can't be opened.
    void this.attachments.open(id);
  }

  private async read(id: AttachmentId): Promise<PdfOpening> {
    let pdf: NotePdf;
    try {
      pdf = await this.bridge.notes.readPdf({ id });
    } catch {
      this.entries.delete(id);
      return { status: NotePdfStatus.Unshowable, document: undefined };
    }
    if (pdf.status !== NotePdfStatus.Ready || pdf.bytes === undefined) {
      // Not kept open: the file may come back (a note restored from the trash brings its files).
      this.entries.delete(id);
      return {
        status: pdf.status === NotePdfStatus.Ready ? NotePdfStatus.Unshowable : pdf.status,
        document: undefined,
      };
    }
    try {
      const document: PdfDocument = await this.engine.open(pdf.bytes);
      return { status: NotePdfStatus.Ready, document };
    } catch {
      return { status: NotePdfStatus.Unshowable, document: undefined };
    }
  }

  private forgetIdle(id: AttachmentId): void {
    const at: number = this.idle.indexOf(id);
    if (at !== -1) {
      this.idle.splice(at, 1);
    }
  }

  private async letGo(id: AttachmentId): Promise<void> {
    const entry: PdfEntry | undefined = this.entries.get(id);
    if (entry === undefined || entry.users > 0) {
      return;
    }
    this.entries.delete(id);
    const opening: PdfOpening = await entry.opening;
    await opening.document?.destroy();
  }
}
