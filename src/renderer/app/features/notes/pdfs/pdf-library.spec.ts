import { TestBed } from '@angular/core/testing';
import type { Attachment } from '@shared/notes/attachment';
import type { AttachmentId } from '@shared/notes/attachment-id';
import { isAttachmentId } from '@shared/notes/is-attachment-id';
import { NotePdfStatus } from '@shared/notes/note-pdf-status';
import { beforeEach, describe, expect, it } from 'vitest';

import { flushAsync } from '../../../../../testing/flush-async';
import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../core/platform/preview-orbit-bridge';
import { PdfEngine } from './pdf-engine';
import { PdfLibrary } from './pdf-library';
import type { PdfOpening } from './pdf-opening';
import { FakePdfEngine } from './testing/fake-pdf-engine';

describe('PdfLibrary', (): void => {
  let bridge: PreviewOrbitBridge;
  let engine: FakePdfEngine;
  let library: PdfLibrary;

  async function attach(fileName: string, text: string = '%PDF-1.4'): Promise<AttachmentId> {
    const kept: Attachment = await bridge.notes.addFileAttachment({ fileName, bytes: new TextEncoder().encode(text) });
    return kept.id;
  }

  beforeEach((): void => {
    bridge = new PreviewOrbitBridge();
    engine = new FakePdfEngine();
    TestBed.configureTestingModule({
      providers: [
        { provide: OrbitBridge, useValue: bridge },
        { provide: PdfEngine, useValue: engine },
      ],
    });
    library = TestBed.inject(PdfLibrary);
  });

  it('opens a PDF once however many boxes show it', async (): Promise<void> => {
    const plan: AttachmentId = await attach('Plan.pdf');

    const [first, second]: ReadonlyArray<PdfOpening> = await Promise.all([library.open(plan), library.open(plan)]);

    expect(first?.status).toBe(NotePdfStatus.Ready);
    expect(second?.document).toBe(first?.document);
    expect(engine.opened).toHaveLength(1);
  });

  it('keeps a few PDFs no box shows, then lets the longest unseen go', async (): Promise<void> => {
    const ids: ReadonlyArray<AttachmentId> = await Promise.all(
      ['a.pdf', 'b.pdf', 'c.pdf', 'd.pdf'].map(async (name: string): Promise<AttachmentId> => attach(name)),
    );
    for (const id of ids) {
      await library.open(id);
      library.close(id);
    }
    await flushAsync();

    expect(engine.opened.map((document: { readonly isDestroyed: boolean }): boolean => document.isDestroyed)).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });

  it('does not let go of a PDF a box still shows', async (): Promise<void> => {
    const ids: ReadonlyArray<AttachmentId> = await Promise.all(
      ['a.pdf', 'b.pdf', 'c.pdf', 'd.pdf', 'e.pdf'].map(async (name: string): Promise<AttachmentId> => attach(name)),
    );
    const shown: AttachmentId | undefined = ids[0];
    if (shown !== undefined) {
      await library.open(shown);
    }
    for (const id of ids.slice(1)) {
      await library.open(id);
      library.close(id);
    }
    await flushAsync();

    expect(engine.opened[0]?.isDestroyed).toBe(false);
  });

  it('says a PDF the notes do not keep is missing', async (): Promise<void> => {
    const missing: string = `${'e'.repeat(64)}.pdf`;
    if (!isAttachmentId(missing)) {
      throw new Error('Not an attachment id.');
    }

    const opening: PdfOpening = await library.open(missing);

    expect(opening).toEqual({ status: NotePdfStatus.Missing, document: undefined });
  });

  it('says a PDF the engine can’t read can’t be shown', async (): Promise<void> => {
    const locked: AttachmentId = await attach('Locked.pdf', '%PDF-1.4 locked');

    await expect(library.open(locked)).resolves.toEqual({ status: NotePdfStatus.Unshowable, document: undefined });
  });

  it('opens one full size in Orbit’s PDF window', async (): Promise<void> => {
    const plan: AttachmentId = await attach('Plan.pdf');

    library.showFullSize(plan);
    await flushAsync();

    expect(bridge.notes.previewed).toEqual([plan]);
  });
});
