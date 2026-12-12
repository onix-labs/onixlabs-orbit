import { TestBed } from '@angular/core/testing';
import type { ConfirmOptions } from '@pebble/services/confirm-options';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import type { Attachment } from '@shared/notes/attachment';
import { noteLimits } from '@shared/notes/note-limits';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../core/platform/preview-orbit-bridge';
import { NoteAttachments } from './note-attachments';

class AnsweringConfirm {
  public readonly asked: Array<ConfirmOptions> = [];

  public constructor(private readonly answer: boolean) {}

  public async ask(options: ConfirmOptions): Promise<boolean> {
    this.asked.push(options);
    return Promise.resolve(this.answer);
  }
}

describe('NoteAttachments', (): void => {
  let bridge: PreviewOrbitBridge;
  let confirm: AnsweringConfirm;

  function create(answer: boolean = true): NoteAttachments {
    confirm = new AnsweringConfirm(answer);
    TestBed.configureTestingModule({
      providers: [
        { provide: OrbitBridge, useValue: bridge },
        { provide: PebbleConfirm, useValue: confirm },
      ],
    });
    return TestBed.inject(NoteAttachments);
  }

  async function keep(name: string, text: string): Promise<Attachment> {
    return bridge.notes.addFileAttachment({ fileName: name, bytes: new TextEncoder().encode(text) });
  }

  beforeEach((): void => {
    bridge = new PreviewOrbitBridge();
  });

  it('attaches dropped files as chips, leaving out one that is too large, and counts the room', async (): Promise<void> => {
    const attachments: NoteAttachments = create();
    const big: File = new File([new Uint8Array(noteLimits.attachmentBytes + 1)], 'huge.zip');

    const pieces: ReadonlyArray<string> = await attachments.attach([new File(['%PDF-1.4'], 'Plan [v2].pdf'), big]);

    expect(pieces).toHaveLength(1);
    expect(pieces[0]).toMatch(/^\[Plan  v2 \.pdf\]\(attachment:[0-9a-f]{64}\.pdf\)$/);
    expect(attachments.usage()).toEqual({ files: 1, bytes: 8 });
  });

  it('attaches the files chosen in the file chooser', async (): Promise<void> => {
    const attachments: NoteAttachments = create();
    bridge.notes.toChoose = [{ fileName: 'Minutes.docx', bytes: new Uint8Array([1, 2]) }];
    await expect(attachments.choose()).resolves.toEqual([expect.stringMatching(/^\[Minutes\.docx\]\(attachment:/)]);
  });

  it('previews a PDF in its own window rather than opening it', async (): Promise<void> => {
    const attachments: NoteAttachments = create();
    const pdf: Attachment = await keep('Plan.pdf', '%PDF-1.4');
    await attachments.open(pdf.id);
    expect(bridge.notes.previewed).toEqual([pdf.id]);
    expect(bridge.notes.opened).toEqual([]);
  });

  it('opens a program only once the user agrees', async (): Promise<void> => {
    const attachments: NoteAttachments = create(false);
    const program: Attachment = await keep('setup.exe', 'MZ');
    await attachments.open(program.id);
    expect(confirm.asked).toEqual([expect.objectContaining({ heading: 'Open “setup.exe”?', confirmLabel: 'Open' })]);
    expect(bridge.notes.opened).toEqual([]);
  });

  it('opens an ordinary file at once', async (): Promise<void> => {
    const attachments: NoteAttachments = create();
    const file: Attachment = await keep('notes.txt', 'hello');
    await attachments.open(file.id);
    expect(confirm.asked).toEqual([]);
    expect(bridge.notes.opened).toEqual([file.id]);
  });
});
