import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { StagedAttachment } from '@shared/mail/staged-attachment';
import { stagedAttachmentIdSchema } from '@shared/mail/staged-attachment-id-schema';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { MailEditor } from './mail-editor';

function paste(editor: HTMLElement, html: string, text: string, files: ReadonlyArray<File> = []): void {
  const event: Event = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'clipboardData', {
    value: {
      files,
      getData: (type: string): string => (type === 'text/html' ? html : text),
    },
  });
  editor.dispatchEvent(event);
}

function selectAll(editor: HTMLElement): void {
  const range: Range = document.createRange();
  range.selectNodeContents(editor);
  document.getSelection()?.removeAllRanges();
  document.getSelection()?.addRange(range);
}

describe('MailEditor', (): void => {
  let fixture: ComponentFixture<MailEditor>;
  let editor: HTMLElement;
  let written: string;
  let pasted: ReadonlyArray<File>;

  beforeEach(async (): Promise<void> => {
    written = '';
    pasted = [];
    fixture = TestBed.createComponent(MailEditor);
    fixture.componentInstance.registerOnChange((value: string): void => {
      written = value;
    });
    fixture.componentInstance.filesPasted.subscribe((files: ReadonlyArray<File>): void => {
      pasted = files;
    });
    await fixture.whenStable();
    fixture.componentInstance.writeValue('Hello **Ada**');
    const found: HTMLElement | null = hostElement(fixture).querySelector('[data-testid="mail-editor"]');
    if (found === null) {
      throw new Error('No editor.');
    }
    editor = found;
  });

  it('shows the Markdown it is given as formatting', (): void => {
    expect(editor.innerHTML).toContain('<strong>Ada</strong>');
  });

  it('makes the selection bold from the toolbar, and writes it as Markdown', (): void => {
    editor.innerHTML = 'plain words';
    selectAll(editor);

    hostElement(fixture).querySelector<HTMLButtonElement>('[data-testid="editor-bold"]')?.click();

    expect(written).toBe('**plain words**');
  });

  it('turns lines into a bulleted list and back', (): void => {
    editor.innerHTML = '<div>Milk</div><div>Eggs</div>';
    selectAll(editor);

    hostElement(fixture).querySelector<HTMLButtonElement>('[data-testid="editor-bulleted"]')?.click();
    expect(written).toBe('- Milk\n- Eggs');

    selectAll(editor);
    hostElement(fixture).querySelector<HTMLButtonElement>('[data-testid="editor-bulleted"]')?.click();
    expect(written).toBe('Milk\nEggs');
  });

  it('cleans pasted HTML of scripts, handlers and remote pictures', (): void => {
    editor.innerHTML = '';
    selectAll(editor);

    paste(
      editor,
      '<p>Hi <b>there</b><img src="https://tracker.example/p.gif" onerror="steal()"><script>steal()</script>' +
        '<a href="javascript:steal()">bad</a> <a href="https://example.com">good</a></p>',
      'Hi there',
    );

    expect(editor.innerHTML).not.toMatch(/<img|<script|onerror|javascript:|tracker\.example/);
    expect(editor.innerHTML).toContain('<strong>there</strong>');
    expect(written).toBe('Hi **there**bad [good](https://example.com)');
  });

  it('hands pasted files on rather than putting them in the text', (): void => {
    const file: File = new File(['x'], 'photo.png', { type: 'image/png' });

    paste(editor, '', '', [file]);

    expect(pasted).toEqual([file]);
  });

  it('refuses a link that is not a web or mail address', async (): Promise<void> => {
    editor.innerHTML = 'click';
    selectAll(editor);
    hostElement(fixture).querySelector<HTMLButtonElement>('[data-testid="editor-link"]')?.click();
    await fixture.whenStable();
    const address: HTMLInputElement | null = hostElement(fixture).querySelector('[data-testid="editor-link-address"]');
    if (address === null) {
      throw new Error('No address field.');
    }

    address.value = 'javascript:alert(1)';
    hostElement(fixture).querySelector<HTMLButtonElement>('[data-testid="editor-link-add"]')?.click();
    await fixture.whenStable();

    expect(editor.innerHTML).not.toContain('javascript:');
    expect(hostElement(fixture).textContent).toContain('A link is a web address');
  });

  it('puts a pasted picture inside the message, and writes it by its staged id', async (): Promise<void> => {
    const id: string = `staged-${'1'.repeat(32)}`;
    const staged: Array<string> = [];
    fixture.componentRef.setInput('pictureStager', {
      stageAttachment: async (file: File): Promise<StagedAttachment> => {
        staged.push(file.name);
        return Promise.resolve({
          id: stagedAttachmentIdSchema.parse(id),
          name: file.name,
          contentType: file.type,
          size: 1,
        });
      },
    });
    URL.createObjectURL = (): string => 'blob:orbit/picture';
    URL.revokeObjectURL = (): void => undefined;
    editor.innerHTML = '';
    selectAll(editor);

    paste(editor, '', '', [new File(['x'], 'chart.png', { type: 'image/png' })]);
    await vi.waitFor((): void => {
      expect(written).toBe(`![chart.png](cid:${id})`);
    });

    expect(staged).toEqual(['chart.png']);
    expect(editor.querySelector('img')?.getAttribute('src')).toBe('blob:orbit/picture');
    expect(pasted).toEqual([]);
  });

  it('sends an SVG as a file rather than a picture, as it can carry a script', (): void => {
    fixture.componentRef.setInput('pictureStager', {
      stageAttachment: async (): Promise<StagedAttachment> => Promise.reject(new Error('Not for SVG.')),
    });
    const svg: File = new File(['<svg onload="x()"/>'], 'logo.svg', { type: 'image/svg+xml' });

    paste(editor, '', '', [svg]);

    expect(pasted).toEqual([svg]);
    expect(editor.querySelector('img')).toBeNull();
  });

  it('never shows a picture the message did not add, such as one from the web', (): void => {
    fixture.componentInstance.writeValue('![pixel](https://tracker.example/p.gif) and text');

    expect(editor.querySelector('img')).toBeNull();
    expect(editor.innerHTML).not.toContain('tracker.example');
  });
});
