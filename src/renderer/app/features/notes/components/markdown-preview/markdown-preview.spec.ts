import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { Attachment } from '@shared/notes/attachment';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { AttachmentImages } from '../../services/attachment-images';
import { MarkdownPreview } from './markdown-preview';

describe('MarkdownPreview', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<MarkdownPreview>;
  let toggled: Array<number>;
  let opened: Array<string>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }, AttachmentImages] });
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

  it('shows an attached file as a chip with its name and size, and previews a PDF from it', async (): Promise<void> => {
    const pdf: Attachment = await bridge.notes.addFileAttachment({
      fileName: 'Plan.pdf',
      bytes: new TextEncoder().encode('%PDF-1.4 and some more'),
    });
    fixture.componentRef.setInput('body', `[Plan.pdf](attachment:${pdf.id})`);
    await fixture.whenStable();
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    await fixture.whenStable();
    const chip: HTMLAnchorElement | null = hostElement(fixture).querySelector('a.attachment-chip');
    expect(chip?.textContent).toBe('Plan.pdf22 bytes');
    expect(chip?.classList.contains('attachment-chip--pdf')).toBe(true);

    chip?.click();
    await fixture.whenStable();

    expect(bridge.notes.previewed).toEqual([pdf.id]);
    expect(bridge.openedLinks).toEqual([]);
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
