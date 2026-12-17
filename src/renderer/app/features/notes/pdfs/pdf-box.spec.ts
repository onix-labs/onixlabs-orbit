import type { AttachmentId } from '@shared/notes/attachment-id';
import { isAttachmentId } from '@shared/notes/is-attachment-id';
import { NotePdfStatus } from '@shared/notes/note-pdf-status';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { flushAsync } from '../../../../../testing/flush-async';
import { ManualIntersectionObserver } from '../../../../../testing/manual-intersection-observer';
import { PdfBox } from './pdf-box';
import { FakePdfDocument } from './testing/fake-pdf-document';
import { RecordingPdfs } from './testing/recording-pdfs';

function idOf(value: string): AttachmentId {
  if (!isAttachmentId(value)) {
    throw new Error(`Not an attachment id: ${value}`);
  }
  return value;
}

const plan: AttachmentId = idOf(`${'a'.repeat(64)}.pdf`);

describe('PdfBox', (): void => {
  let pdfs: RecordingPdfs;
  let boxes: Array<PdfBox>;

  function make(name: string = 'Plan.pdf'): PdfBox {
    const box: PdfBox = new PdfBox(plan, name, pdfs);
    document.body.appendChild(box.element);
    boxes.push(box);
    return box;
  }

  function slots(box: PdfBox): ReadonlyArray<HTMLElement> {
    return Array.from(box.element.querySelectorAll<HTMLElement>('.note-pdf__page'));
  }

  function drawnWidth(slot: HTMLElement | undefined): number {
    return slot?.querySelector('canvas')?.width ?? -1;
  }

  async function bringIntoView(box: PdfBox): Promise<void> {
    ManualIntersectionObserver.show([box.element]);
    await flushAsync();
  }

  beforeEach((): void => {
    ManualIntersectionObserver.install();
    pdfs = new RecordingPdfs();
    boxes = [];
  });

  afterEach((): void => {
    for (const box of boxes) {
      box.destroy();
      box.element.remove();
    }
    ManualIntersectionObserver.uninstall();
  });

  it('shows the name and a way to open it full size, and loads nothing until it nears the screen', (): void => {
    const box: PdfBox = make();

    expect(box.element.querySelector('.note-pdf__name')?.textContent).toBe('Plan.pdf');
    expect(box.element.querySelector('[data-testid="note-pdf-open"]')?.textContent).toBe('Open full size');
    expect(pdfs.opened).toEqual([]);
  });

  it('opens once in view, says how many pages, and draws only those in view', async (): Promise<void> => {
    const box: PdfBox = make();

    await bringIntoView(box);
    const pages: ReadonlyArray<HTMLElement> = slots(box);
    ManualIntersectionObserver.show(pages.slice(0, 1));
    await flushAsync();

    expect(pdfs.opened).toEqual([plan]);
    expect(box.element.querySelector('[data-testid="note-pdf-count"]')?.textContent).toBe('3 pages');
    expect(pages).toHaveLength(3);
    expect(pdfs.documents.get(plan)?.drawn).toEqual([1]);
    expect(drawnWidth(pages[0])).toBeGreaterThan(0);
    expect(drawnWidth(pages[1])).toBe(0);
  });

  it('clears a page scrolled far away, and draws it again on the way back', async (): Promise<void> => {
    const box: PdfBox = make();
    await bringIntoView(box);
    const page: HTMLElement | undefined = slots(box)[0];
    const pages: ReadonlyArray<HTMLElement> = page === undefined ? [] : [page];

    ManualIntersectionObserver.show(pages);
    await flushAsync();
    ManualIntersectionObserver.show(pages, false);
    await flushAsync();
    expect(drawnWidth(page)).toBe(0);

    ManualIntersectionObserver.show(pages);
    await flushAsync();
    expect(drawnWidth(page)).toBeGreaterThan(0);
    expect(pdfs.documents.get(plan)?.drawn).toEqual([1, 1]);
  });

  it('says one page, not one pages', async (): Promise<void> => {
    pdfs.documents.set(plan, new FakePdfDocument(1));
    const box: PdfBox = make();

    await bringIntoView(box);

    expect(box.element.querySelector('[data-testid="note-pdf-count"]')?.textContent).toBe('1 page');
  });

  it('opens Orbit’s PDF window from its button', (): void => {
    const box: PdfBox = make();

    box.element.querySelector<HTMLButtonElement>('[data-testid="note-pdf-open"]')?.click();

    expect(pdfs.shownFullSize).toEqual([plan]);
  });

  it('shows a missing PDF as a line saying so, as a missing picture shows', async (): Promise<void> => {
    pdfs.statuses.set(plan, NotePdfStatus.Missing);
    const box: PdfBox = make('Old plan.pdf');

    await bringIntoView(box);

    expect(box.element.className).toBe('note-pdf-missing');
    expect(box.element.textContent).toBe('PDF not found: Old plan.pdf');
  });

  it('says when a PDF can’t be shown, keeping the way to open it full size', async (): Promise<void> => {
    pdfs.statuses.set(plan, NotePdfStatus.Unshowable);
    const box: PdfBox = make();

    await bringIntoView(box);

    expect(box.element.textContent).toContain('can’t be shown in the note');
    expect(box.element.querySelector('[data-testid="note-pdf-open"]')).not.toBeNull();
  });

  it('lets go of the PDF and stops watching once gone', async (): Promise<void> => {
    const box: PdfBox = make();
    await bringIntoView(box);

    box.destroy();

    expect(pdfs.closed).toEqual([plan]);
    expect(ManualIntersectionObserver.watchedCount).toBe(0);
  });

  it('closes nothing it never opened', (): void => {
    const box: PdfBox = make();

    box.destroy();

    expect(pdfs.closed).toEqual([]);
  });

  it('keeps the name from the note as text', (): void => {
    const box: PdfBox = make('<img src=x onerror=alert(1)>.pdf');

    expect(box.element.querySelector('img')).toBeNull();
    expect(box.element.querySelector('.note-pdf__name')?.textContent).toBe('<img src=x onerror=alert(1)>.pdf');
  });
});
