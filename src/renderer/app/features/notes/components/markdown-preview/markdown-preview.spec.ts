import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { Attachment } from '@shared/notes/attachment';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { flushAsync } from '../../../../../../testing/flush-async';
import { hostElement } from '../../../../../../testing/host-element';
import { ManualIntersectionObserver } from '../../../../../../testing/manual-intersection-observer';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { PdfEngine } from '../../pdfs/pdf-engine';
import { FakePdfEngine } from '../../pdfs/testing/fake-pdf-engine';
import { AttachmentImages } from '../../services/attachment-images';
import { MarkdownPreview } from './markdown-preview';

describe('MarkdownPreview', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<MarkdownPreview>;
  let toggled: Array<number>;
  let opened: Array<string>;
  let engine: FakePdfEngine;

  async function settle(): Promise<void> {
    await fixture.whenStable();
    await flushAsync();
    await fixture.whenStable();
  }

  beforeEach(async (): Promise<void> => {
    ManualIntersectionObserver.install();
    bridge = new PreviewOrbitBridge();
    engine = new FakePdfEngine(2);
    TestBed.configureTestingModule({
      providers: [
        { provide: OrbitBridge, useValue: bridge },
        { provide: PdfEngine, useValue: engine },
        AttachmentImages,
      ],
    });
    fixture = TestBed.createComponent(MarkdownPreview);
    fixture.componentRef.setInput(
      'body',
      '# Plan\n\n- [ ] one\n- [x] two\n\nSee [[Budget]] and [site](https://onixlabs.io)',
    );
    toggled = [];
    opened = [];
    fixture.componentInstance.taskToggled.subscribe((index: number): void => {
      toggled.push(index);
    });
    fixture.componentInstance.linkOpened.subscribe((title: string): void => {
      opened.push(title);
    });
    await fixture.whenStable();
  });

  afterEach((): void => {
    ManualIntersectionObserver.uninstall();
  });

  it('renders the Markdown', (): void => {
    expect(queryByTestId(fixture, 'note-preview')?.querySelector('h1')?.textContent).toBe('Plan');
  });

  it('asks to tick the box that was clicked', (): void => {
    const boxes: NodeListOf<HTMLInputElement> = hostElement(fixture).querySelectorAll('input[type="checkbox"]');
    boxes[1]?.click();
    expect(toggled).toEqual([1]);
  });

  it('opens wiki links as notes and web links in the browser', (): void => {
    const element: HTMLElement = hostElement(fixture);
    element.querySelector<HTMLAnchorElement>('a[data-note-link]')?.click();
    element.querySelector<HTMLAnchorElement>('a[href^="https"]')?.click();
    expect(opened).toEqual(['Budget']);
    expect(bridge.openedLinks).toEqual(['https://onixlabs.io']);
  });

  it('hides pictures from the internet until asked, and shows the note’s own', async (): Promise<void> => {
    fixture.componentRef.setInput(
      'body',
      '![tracker](https://evil.example/?d=secret) ![own](data:image/png;base64,AAAA) <img src="https://evil.example/b">',
    );
    await fixture.whenStable();
    const images: () => ReadonlyArray<string | null> = (): ReadonlyArray<string | null> =>
      Array.from(queryByTestId(fixture, 'note-preview')?.querySelectorAll('img') ?? []).map(
        (image: HTMLImageElement): string | null => image.getAttribute('src'),
      );
    expect(images()).toEqual([null, 'data:image/png;base64,AAAA', null]);
    expect(queryByTestId(fixture, 'note-images-notice')?.textContent).toContain('2 pictures');

    queryByTestId(fixture, 'show-note-images')?.click();
    await fixture.whenStable();
    expect(images()).toEqual([
      'https://evil.example/?d=secret',
      'data:image/png;base64,AAAA',
      'https://evil.example/b',
    ]);
    expect(queryByTestId(fixture, 'note-images-notice')).toBeUndefined();
  });

  it('shows an attached file among text as a chip with its name and size, and opens it', async (): Promise<void> => {
    const file: Attachment = await bridge.notes.addFileAttachment({
      fileName: 'Minutes.txt',
      bytes: new TextEncoder().encode('Agreed on the plan.'),
    });
    fixture.componentRef.setInput('body', `See [Minutes.txt](attachment:${file.id}) first.`);
    await settle();
    const chip: HTMLAnchorElement | null = hostElement(fixture).querySelector('a.attachment-chip');
    expect(chip?.textContent).toBe('Minutes.txt19 bytes');

    chip?.click();
    await fixture.whenStable();

    expect(bridge.notes.opened).toEqual([file.id]);
    expect(bridge.openedLinks).toEqual([]);
  });

  it('shows a PDF inside the note, its pages once in view, and opens it full size', async (): Promise<void> => {
    const pdf: Attachment = await bridge.notes.addFileAttachment({
      fileName: 'Plan.pdf',
      bytes: new TextEncoder().encode('%PDF-1.4 and some more'),
    });
    fixture.componentRef.setInput('body', `# Plan\n\n[Plan.pdf](attachment:${pdf.id})`);
    await settle();
    const box: HTMLElement | undefined = queryByTestId(fixture, 'note-pdf');
    expect(box?.querySelector('.note-pdf__name')?.textContent).toBe('Plan.pdf');
    expect(hostElement(fixture).querySelector('a.attachment-chip')).toBeNull();
    expect(engine.opened).toHaveLength(0);

    ManualIntersectionObserver.show(box === undefined ? [] : [box]);
    await flushAsync();
    expect(queryByTestId(fixture, 'note-pdf-count')?.textContent).toBe('2 pages');

    queryByTestId(fixture, 'note-pdf-open')?.click();
    await flushAsync();
    expect(bridge.notes.previewed).toEqual([pdf.id]);
  });

  it('keeps its PDFs drawn as the note is rendered again', async (): Promise<void> => {
    const pdf: Attachment = await bridge.notes.addFileAttachment({
      fileName: 'Plan.pdf',
      bytes: new TextEncoder().encode('%PDF-1.4'),
    });
    fixture.componentRef.setInput('body', `[Plan.pdf](attachment:${pdf.id})`);
    await settle();
    const box: HTMLElement | undefined = queryByTestId(fixture, 'note-pdf');

    fixture.componentRef.setInput('body', `Before\n\n[Plan.pdf](attachment:${pdf.id})`);
    await settle();

    expect(queryByTestId(fixture, 'note-pdf')).toBe(box);
  });

  it('shows a PDF the notes no longer keep as missing', async (): Promise<void> => {
    fixture.componentRef.setInput('body', `[Old.pdf](attachment:${'d'.repeat(64)}.pdf)`);
    await settle();
    const box: HTMLElement | undefined = queryByTestId(fixture, 'note-pdf');

    ManualIntersectionObserver.show(box === undefined ? [] : [box]);
    await flushAsync();

    expect(box?.textContent).toBe('PDF not found: Old.pdf');
  });

  it('hides pictures again when it shows another note', async (): Promise<void> => {
    fixture.componentRef.setInput('source', 'note-1');
    fixture.componentRef.setInput('body', '![a](https://example.com/a.png)');
    await fixture.whenStable();
    queryByTestId(fixture, 'show-note-images')?.click();
    await fixture.whenStable();
    fixture.componentRef.setInput('source', 'note-2');
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'note-images-notice')).not.toBeUndefined();
  });
});
