import type { AttachmentId } from '@shared/notes/attachment-id';
import { NotePdfStatus } from '@shared/notes/note-pdf-status';

import type { NotePdfs } from './note-pdfs';
import type { PdfDocument } from './pdf-document';
import type { PdfOpening } from './pdf-opening';
import type { PdfPageSize } from './pdf-page-size';

/** The height of the scrolling pages, in pixels (30rem, as `.note-pdf__pages` draws it). */
export const pdfPagesHeight: number = 480;
/** The height of the bar above the pages. */
export const pdfBarHeight: number = 40;
/** The height of the line saying a PDF is missing. */
export const pdfMissingHeight: number = 32;
/** The width a page is drawn at before the box has been laid out. */
const fallbackWidth: number = 640;
/** How far beyond the visible part of the note a PDF starts loading, and its pages drawing. */
const lookAhead: string = '50% 0px';

/**
 * A PDF drawn inside a note: a bar with its name, its page count and "Open full size" (Orbit's PDF
 * window), over a scrolling box of its pages. Nothing loads until the box nears the screen; then
 * the file is read and only the pages in or near the box's view are drawn, and those scrolled far
 * away are cleared again, so a note full of PDFs stays light. The DOM is built with createElement;
 * the name from the note only ever becomes `textContent`. A missing file shows as a line saying so.
 */
export class PdfBox {
  public readonly element: HTMLDivElement;

  private readonly bar: HTMLDivElement;
  private readonly count: HTMLSpanElement;
  private readonly pages: HTMLDivElement;
  private readonly slots: Array<HTMLDivElement> = [];
  private readonly drawing: Set<number> = new Set<number>();
  private readonly visible: Set<number> = new Set<number>();
  private boxWatcher: IntersectionObserver | undefined = undefined;
  private pageWatcher: IntersectionObserver | undefined = undefined;
  private document: PdfDocument | undefined = undefined;
  private isOpened: boolean = false;
  private isDestroyed: boolean = false;

  /**
   * @param id The PDF.
   * @param name Its name, as the note's link gives it.
   * @param pdfs Where it is read from and opened full size.
   * @param resized Called when the box changes height (once known to be missing, say).
   */
  public constructor(
    private readonly id: AttachmentId,
    private readonly name: string,
    private readonly pdfs: NotePdfs,
    private readonly resized: () => void = (): void => undefined,
  ) {
    this.element = document.createElement('div');
    this.element.className = 'note-pdf';
    this.element.dataset['pdfAttachment'] = id;
    this.element.setAttribute('data-testid', 'note-pdf');

    this.bar = document.createElement('div');
    this.bar.className = 'note-pdf__bar';
    const title: HTMLSpanElement = document.createElement('span');
    title.className = 'note-pdf__name';
    title.textContent = name;
    this.count = document.createElement('span');
    this.count.className = 'note-pdf__count';
    this.count.setAttribute('data-testid', 'note-pdf-count');
    const open: HTMLButtonElement = document.createElement('button');
    open.type = 'button';
    open.className = 'note-pdf__open';
    open.textContent = 'Open full size';
    open.setAttribute('data-testid', 'note-pdf-open');
    open.addEventListener('click', (event: MouseEvent): void => {
      event.preventDefault();
      event.stopPropagation();
      this.pdfs.showFullSize(this.id);
    });
    this.bar.append(title, this.count, open);

    this.pages = document.createElement('div');
    this.pages.className = 'note-pdf__pages';
    this.pages.setAttribute('role', 'group');
    this.pages.setAttribute('aria-label', `${name}, PDF`);

    this.element.append(this.bar, this.pages);
    this.watchBox();
  }

  /** The height the box takes, for an editor sizing it before it is drawn. */
  public static get estimatedHeight(): number {
    return pdfBarHeight + pdfPagesHeight;
  }

  /** Stops watching and lets go of the PDF. */
  public destroy(): void {
    if (this.isDestroyed) {
      return;
    }
    this.isDestroyed = true;
    this.boxWatcher?.disconnect();
    this.pageWatcher?.disconnect();
    if (this.isOpened) {
      this.pdfs.close(this.id);
    }
    this.document = undefined;
  }

  // Without IntersectionObserver (never so in Orbit) nothing loads: better nothing than every PDF
  // in the note at once.
  private watchBox(): void {
    if (typeof IntersectionObserver === 'undefined') {
      return;
    }
    this.boxWatcher = new IntersectionObserver(
      (entries: ReadonlyArray<IntersectionObserverEntry>): void => {
        if (entries.some((entry: IntersectionObserverEntry): boolean => entry.isIntersecting)) {
          this.boxWatcher?.disconnect();
          void this.load();
        }
      },
      { rootMargin: lookAhead },
    );
    this.boxWatcher.observe(this.element);
  }

  private async load(): Promise<void> {
    this.isOpened = true;
    this.element.classList.add('note-pdf--loading');
    const opening: PdfOpening = await this.pdfs.open(this.id);
    if (this.isDestroyed) {
      return;
    }
    this.element.classList.remove('note-pdf--loading');
    if (opening.status === NotePdfStatus.Missing) {
      this.showMissing();
      return;
    }
    if (opening.document === undefined) {
      this.showUnshowable();
      return;
    }
    this.document = opening.document;
    const count: number = opening.document.pageCount;
    this.count.textContent = count === 1 ? '1 page' : `${String(count)} pages`;
    await this.layOutPages(opening.document);
  }

  private async layOutPages(pdf: PdfDocument): Promise<void> {
    let first: PdfPageSize;
    try {
      first = await pdf.pageSize(1);
    } catch {
      this.showUnshowable();
      return;
    }
    if (this.isDestroyed) {
      return;
    }
    for (let page: number = 1; page <= pdf.pageCount; page++) {
      const slot: HTMLDivElement = document.createElement('div');
      slot.className = 'note-pdf__page';
      slot.dataset['page'] = String(page);
      setShape(slot, first);
      const canvas: HTMLCanvasElement = document.createElement('canvas');
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', `Page ${String(page)}`);
      canvas.width = 0;
      canvas.height = 0;
      slot.appendChild(canvas);
      this.slots.push(slot);
    }
    this.pages.append(...this.slots);
    this.watchPages();
  }

  private watchPages(): void {
    this.pageWatcher = new IntersectionObserver(
      (entries: ReadonlyArray<IntersectionObserverEntry>): void => {
        for (const entry of entries) {
          const page: number = Number(entry.target.getAttribute('data-page'));
          if (entry.isIntersecting) {
            this.visible.add(page);
            void this.draw(page);
          } else {
            this.visible.delete(page);
            this.clear(page);
          }
        }
      },
      { root: this.pages, rootMargin: lookAhead },
    );
    for (const slot of this.slots) {
      this.pageWatcher.observe(slot);
    }
  }

  private async draw(page: number): Promise<void> {
    const slot: HTMLDivElement | undefined = this.slots[page - 1];
    const canvas: HTMLCanvasElement | null = slot?.querySelector('canvas') ?? null;
    const pdf: PdfDocument | undefined = this.document;
    if (slot === undefined || canvas === null || pdf === undefined || this.drawing.has(page) || canvas.width > 0) {
      return;
    }
    this.drawing.add(page);
    try {
      setShape(slot, await pdf.pageSize(page));
      await pdf.drawPage(page, canvas, slot.clientWidth > 0 ? slot.clientWidth : fallbackWidth);
    } catch {
      // A page PDF.js can't draw stays blank; the rest of the file still shows.
    } finally {
      this.drawing.delete(page);
    }
    if (!this.visible.has(page) || this.isDestroyed) {
      this.clear(page);
    }
  }

  private clear(page: number): void {
    const canvas: HTMLCanvasElement | null = this.slots[page - 1]?.querySelector('canvas') ?? null;
    if (canvas !== null && !this.drawing.has(page)) {
      canvas.width = 0;
      canvas.height = 0;
    }
  }

  private showMissing(): void {
    this.element.className = 'note-pdf-missing';
    this.element.setAttribute('role', 'note');
    this.element.replaceChildren(this.name === '' ? 'PDF not found' : `PDF not found: ${this.name}`);
    this.resized();
  }

  private showUnshowable(): void {
    this.element.classList.add('note-pdf--unshowable');
    const notice: HTMLParagraphElement = document.createElement('p');
    notice.className = 'note-pdf__notice';
    notice.textContent = 'This PDF can’t be shown in the note. Open it full size instead.';
    this.pages.replaceChildren(notice);
    this.resized();
  }
}

function setShape(slot: HTMLDivElement, size: PdfPageSize): void {
  if (size.width > 0 && size.height > 0) {
    slot.style.aspectRatio = `${String(size.width)} / ${String(size.height)}`;
  }
}
