import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { IpcChannel } from '@shared/ipc/ipc-channel';
import type { PageChannel } from '@shared/ipc/page-channel';
import type { Attachment } from '@shared/notes/attachment';
import { noteLimits } from '@shared/notes/note-limits';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { IpcInvocation } from '../../ipc/ipc-invocation';
import type { IpcListener } from '../../ipc/ipc-listener';
import { IpcMainPort } from '../../ipc/ipc-main-port';
import { IpcRegistry } from '../../ipc/ipc-registry';
import type { PageMessageListener } from '../../ipc/page-message-listener';
import type { PageQuestionListener } from '../../ipc/page-question-listener';
import { TrustedSenderPolicy } from '../../ipc/trusted-sender-policy';
import { FileQuarantine } from '../../security/file-quarantine';
import { createSilentLogger } from '../../testing/create-silent-logger';
import { RecordingAttachmentViewer } from '../../testing/recording-attachment-viewer';
import { RecordingFileOpener } from '../../testing/recording-file-opener';
import { NotesTestBed } from '../testing/notes-test-bed';
import { AttachmentChooser } from './attachment-chooser';
import { AttachmentHandlers } from './attachment-handlers';
import { AttachmentOpener } from './attachment-opener';
import { AttachmentSavePicker } from './attachment-save-picker';
import { NoteSharedAttachments } from './note-shared-attachments';

const appWindow: IpcInvocation = { senderId: 7, senderUrl: 'app://orbit/', isTopFrame: true };

class MemoryIpcMainPort extends IpcMainPort {
  private readonly listeners: Map<IpcChannel, IpcListener> = new Map<IpcChannel, IpcListener>();

  public handle(channel: IpcChannel, listener: IpcListener): void {
    this.listeners.set(channel, listener);
  }

  public listen(_channel: PageChannel, _listener: PageMessageListener): void {
    // Notes listen to no web pages.
  }

  public answer(_channel: PageChannel, _listener: PageQuestionListener): void {
    // Notes answer no web pages.
  }

  public async invoke(channel: IpcChannel, payload: unknown): Promise<unknown> {
    const listener: IpcListener | undefined = this.listeners.get(channel);
    if (listener === undefined) {
      throw new Error(`Nothing handles ${channel}.`);
    }
    return listener(appWindow, payload);
  }
}

class ChosenFiles extends AttachmentChooser {
  public paths: ReadonlyArray<string> = [];
  public readonly askedBy: Array<number> = [];

  public async choose(senderId: number): Promise<ReadonlyArray<string>> {
    this.askedBy.push(senderId);
    return Promise.resolve(this.paths);
  }
}

interface KeptReply {
  readonly value: Attachment;
}

class NoSavePicker extends AttachmentSavePicker {
  public async pick(_suggestedName: string, _senderId: number): Promise<string | undefined> {
    return Promise.resolve(undefined);
  }
}

class NoQuarantine extends FileQuarantine {
  public async mark(_path: string): Promise<void> {
    return Promise.resolve();
  }
}

function isKept(value: unknown): value is KeptReply {
  return (
    typeof value === 'object' &&
    value !== null &&
    'value' in value &&
    typeof value.value === 'object' &&
    value.value !== null &&
    'id' in value.value &&
    typeof value.value.id === 'string'
  );
}

describe('AttachmentHandlers', (): void => {
  let bed: NotesTestBed;
  let port: MemoryIpcMainPort;
  let chooser: ChosenFiles;

  beforeEach(async (): Promise<void> => {
    bed = await NotesTestBed.create();
    port = new MemoryIpcMainPort();
    chooser = new ChosenFiles();
    const opener: AttachmentOpener = new AttachmentOpener(
      bed.attachments,
      bed.files,
      new RecordingAttachmentViewer(),
      new RecordingFileOpener(),
      new NoQuarantine(),
    );
    new AttachmentHandlers(
      bed.attachments,
      opener,
      new NoteSharedAttachments(bed.attachments, opener, chooser, new NoSavePicker(), bed.files, new NoQuarantine()),
    ).register(new IpcRegistry(port, new TrustedSenderPolicy(['app://orbit']), createSilentLogger()));
  });

  afterEach(async (): Promise<void> => {
    await bed.dispose();
  });

  it('keeps the files chosen over the window that asked, leaving out one too large', async (): Promise<void> => {
    const small: string = join(bed.folder, 'Plan.pdf');
    const large: string = join(bed.folder, 'Huge.zip');
    await writeFile(small, '%PDF-1.4');
    await writeFile(large, new Uint8Array(noteLimits.attachmentBytes + 1));
    chooser.paths = [small, large];

    const kept: unknown = await port.invoke(IpcChannel.NotesChooseAttachments, undefined);

    expect(chooser.askedBy).toEqual([7]);
    expect(kept).toEqual({
      ok: true,
      value: [expect.objectContaining({ fileName: 'Plan.pdf', mediaType: 'application/pdf' })],
    });
    await expect(port.invoke(IpcChannel.NotesAttachmentUsage, undefined)).resolves.toEqual({
      ok: true,
      value: { files: 1, bytes: 8 },
    });
  });

  it('says why when nothing chosen could be kept', async (): Promise<void> => {
    chooser.paths = [bed.folder];
    await expect(port.invoke(IpcChannel.NotesChooseAttachments, undefined)).resolves.toMatchObject({ ok: false });
  });

  it('hands a kept PDF to the window, says when it is missing, and takes no other address', async (): Promise<void> => {
    const added: unknown = await port.invoke(IpcChannel.NotesAddFileAttachment, {
      fileName: 'Plan.pdf',
      bytes: new Uint8Array(Buffer.from('%PDF-1.4')),
    });
    const id: string = isKept(added) ? added.value.id : '';

    await expect(port.invoke(IpcChannel.NotesReadPdf, { id })).resolves.toMatchObject({
      ok: true,
      value: { status: 'ready', bytes: Buffer.from('%PDF-1.4') },
    });
    await expect(port.invoke(IpcChannel.NotesReadPdf, { id: `${'c'.repeat(64)}.pdf` })).resolves.toEqual({
      ok: true,
      value: { status: 'missing', bytes: undefined },
    });
    await expect(port.invoke(IpcChannel.NotesReadPdf, { id: '../secret.pdf' })).resolves.toMatchObject({ ok: false });
  });

  it('takes dropped bytes, but no more than one attachment may hold', async (): Promise<void> => {
    await expect(
      port.invoke(IpcChannel.NotesAddFileAttachment, { fileName: 'a.txt', bytes: new Uint8Array([104, 105]) }),
    ).resolves.toMatchObject({ ok: true, value: { fileName: 'a.txt', size: 2 } });
    await expect(
      port.invoke(IpcChannel.NotesAddFileAttachment, {
        fileName: 'b.bin',
        bytes: new Uint8Array(noteLimits.attachmentBytes + 1),
      }),
    ).resolves.toMatchObject({ ok: false });
    await expect(
      port.invoke(IpcChannel.NotesAddFileAttachment, { fileName: 'c.txt', path: '/etc/passwd' }),
    ).resolves.toMatchObject({ ok: false });
  });
});
