import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { FileQuarantine } from '../../security/file-quarantine';
import { FolderAttachmentSaver } from './folder-attachment-saver';

class RecordingQuarantine extends FileQuarantine {
  public readonly marked: Array<string> = [];

  public async mark(path: string): Promise<void> {
    this.marked.push(path);
    return Promise.resolve();
  }
}

describe('FolderAttachmentSaver', (): void => {
  let folder: string;
  let quarantine: RecordingQuarantine;

  beforeEach(async (): Promise<void> => {
    folder = await mkdtemp(join(tmpdir(), 'orbit-attachments-'));
    quarantine = new RecordingQuarantine();
  });

  afterEach(async (): Promise<void> => {
    await rm(folder, { recursive: true, force: true });
  });

  it('never overwrites a file', async (): Promise<void> => {
    const saver: FolderAttachmentSaver = new FolderAttachmentSaver((): string => folder, quarantine);
    await expect(saver.save('report.pdf', new TextEncoder().encode('one'))).resolves.toBe('report.pdf');
    await expect(saver.save('report.pdf', new TextEncoder().encode('two'))).resolves.toBe('report (1).pdf');
    await expect(readFile(join(folder, 'report.pdf'), 'utf8')).resolves.toBe('one');
  });

  it('keeps a hostile name inside the folder', async (): Promise<void> => {
    const saver: FolderAttachmentSaver = new FolderAttachmentSaver((): string => folder, quarantine);
    const name: string = await saver.save('../escape.txt', new Uint8Array([1]));
    await expect(readFile(join(folder, name))).resolves.toHaveLength(1);
  });

  it('marks each saved file as downloaded from the internet', async (): Promise<void> => {
    const saver: FolderAttachmentSaver = new FolderAttachmentSaver((): string => folder, quarantine);
    await saver.save('setup.pkg', new Uint8Array([1]));
    expect(quarantine.marked).toEqual([join(folder, 'setup.pkg')]);
  });
});
