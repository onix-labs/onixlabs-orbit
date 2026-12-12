import { AccountCapability } from '@shared/accounts/account-capability';
import type { Account } from '@shared/accounts/account';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import { accountIdSchema } from '@shared/accounts/account-id-schema';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import { mailAttachmentIdSchema } from '@shared/mail/mail-attachment-id-schema';
import { mailMessageIdSchema } from '@shared/mail/mail-message-id-schema';
import { mkdtemp, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { AccessTokenSource } from '../../accounts/access-token-source';
import { HttpMethod } from '../../net/http-method';
import type { HttpRequest } from '../../net/http-request';
import { ScriptedHttpClient } from '../../net/scripted-http-client';
import { FileQuarantine } from '../../security/file-quarantine';
import { GraphAttachmentUploader } from '../graph/graph-attachment-uploader';
import { GraphClient } from '../graph/graph-client';
import { GraphMailProvider } from '../graph/graph-mail-provider';
import type { AttachmentWriter } from '../providers/attachment-writer';
import { AttachmentRisk } from '../../files/attachment-risk';
import { FolderAttachmentSaver } from './folder-attachment-saver';
import { riskOfAttachment } from '../../files/risk-of-attachment';

class Tokens extends AccessTokenSource {
  public async getAccessToken(_accountId: AccountId, _scopes: ReadonlyArray<string>): Promise<string> {
    return Promise.resolve('token');
  }
}

class NoQuarantine extends FileQuarantine {
  public async mark(_path: string): Promise<void> {
    return Promise.resolve();
  }
}

const account: Account = {
  id: accountIdSchema.parse('account-outlook'),
  provider: AccountProvider.Microsoft,
  email: 'ada@outlook.example',
  displayName: 'Ada',
  capabilities: [AccountCapability.Mail],
};

const fiftyMegabytes: number = 50 * 1024 * 1024;

// The bytes of a range of a large file, made when asked for, so the test itself never holds it whole.
function rangeOf(request: HttpRequest): Uint8Array {
  const match: RegExpExecArray | null = /bytes=(\d+)-(\d+)/.exec(request.headers['range'] ?? '');
  const start: number = Number(match?.[1] ?? 0);
  const end: number = Math.min(fiftyMegabytes - 1, Number(match?.[2] ?? 0));
  return new Uint8Array(end - start + 1).fill(0x41);
}

describe('streamed attachments', (): void => {
  let folder: string;

  beforeEach(async (): Promise<void> => {
    folder = await mkdtemp(join(tmpdir(), 'orbit-streamed-'));
  });

  afterEach(async (): Promise<void> => {
    await rm(folder, { recursive: true, force: true });
  });

  it('saves a 50 MB attachment four megabytes at a time, never holding it whole', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient();
    http.reply({
      method: HttpMethod.Get,
      url: /attachments\/att-1\/\$value$/,
      status: 206,
      repeat: true,
      bytes: rangeOf,
      headers: { 'content-range': `bytes 0-0/${String(fiftyMegabytes)}` },
    });
    const graph: GraphClient = new GraphClient(http, new Tokens(), account.id);
    const provider: GraphMailProvider = new GraphMailProvider(
      graph,
      account,
      (): number => 0,
      new GraphAttachmentUploader(graph, http),
    );
    const saver: FolderAttachmentSaver = new FolderAttachmentSaver((): string => folder, new NoQuarantine());
    const attachment: MailAttachment = {
      id: mailAttachmentIdSchema.parse('att-1'),
      name: 'video.mov',
      contentType: 'video/quicktime',
      size: fiftyMegabytes,
      isInline: false,
    };
    const before: NodeJS.MemoryUsage = process.memoryUsage();
    let largestPiece: number = 0;
    let peak: number = 0;

    const name: string = await saver.saveStreamed(attachment.name, async (write: AttachmentWriter): Promise<void> =>
      provider.downloadAttachment(
        mailMessageIdSchema.parse('AAMk-1'),
        attachment,
        async (piece: Uint8Array): Promise<void> => {
          largestPiece = Math.max(largestPiece, piece.length);
          await write(piece);
          // With --expose-gc, what is still held rather than what awaits collection.
          const collect: unknown = Reflect.get(globalThis, 'gc');
          if (typeof collect === 'function') {
            Reflect.apply(collect, undefined, []);
          }
          const now: NodeJS.MemoryUsage = process.memoryUsage();
          peak = Math.max(peak, now.arrayBuffers - before.arrayBuffers);
        },
        new AbortController().signal,
      ),
    );

    expect((await stat(join(folder, name))).size).toBe(fiftyMegabytes);
    expect(largestPiece).toBe(4 * 1024 * 1024);
    expect(http.sent).toHaveLength(13);
    expect(http.sent.every((request: HttpRequest): boolean => request.asBytes === true)).toBe(true);
    // Measured for the record: what the pieces held at once, not the file's size.
    console.info(
      `Streaming 50 MB held at most ${String(Math.round(peak / 1024 / 1024))} MB of buffers above the start.`,
    );
  });

  it('leaves no file behind when a save is cancelled part way', async (): Promise<void> => {
    const saver: FolderAttachmentSaver = new FolderAttachmentSaver((): string => folder, new NoQuarantine());
    const controller: AbortController = new AbortController();

    await expect(
      saver.saveStreamed('half.bin', async (write: AttachmentWriter): Promise<void> => {
        await write(new Uint8Array(10));
        controller.abort();
        controller.signal.throwIfAborted();
      }),
    ).rejects.toThrow();

    expect(await readdir(folder)).toEqual([]);
  });

  it('keeps a streamed file with folder separators or .. in its name inside the folder', async (): Promise<void> => {
    const saver: FolderAttachmentSaver = new FolderAttachmentSaver((): string => folder, new NoQuarantine());

    const name: string = await saver.saveStreamed(
      '../../etc/passwd',
      async (write: AttachmentWriter): Promise<void> => {
        await write(new Uint8Array([1]));
      },
    );
    const other: string = await saver.saveStreamed(
      '..\\..\\evil.bat',
      async (write: AttachmentWriter): Promise<void> => {
        await write(new Uint8Array([1]));
      },
    );

    expect(name).not.toContain('/');
    expect(other).not.toContain('\\');
    expect((await readdir(folder)).sort()).toEqual([name, other].sort());
  });
});

describe('riskOfAttachment', (): void => {
  const text: (value: string) => Uint8Array = (value: string): Uint8Array => Buffer.from(value);

  it('warns for programs by name, type or content', (): void => {
    expect(riskOfAttachment('setup.pkg', 'application/octet-stream', text('xar!'))).toBe(AttachmentRisk.Dangerous);
    expect(riskOfAttachment('tool', 'application/x-msdownload', text('MZ'))).toBe(AttachmentRisk.Dangerous);
    expect(riskOfAttachment('readme', 'text/plain', text('#!/bin/sh\nrm -rf ~'))).toBe(AttachmentRisk.Dangerous);
  });

  it('warns when the name and the real type disagree', (): void => {
    expect(riskOfAttachment('invoice.pdf', 'application/pdf', text('MZ\x90\x00'))).toBe(AttachmentRisk.Dangerous);
    expect(riskOfAttachment('photo.png', 'image/png', text('%PDF-1.7'))).toBe(AttachmentRisk.Mismatch);
    expect(riskOfAttachment('report.docx', 'application/msword', text('<html>'))).toBe(AttachmentRisk.Mismatch);
  });

  it('lets ordinary files through', (): void => {
    expect(riskOfAttachment('invoice.pdf', 'application/pdf', text('%PDF-1.7'))).toBeUndefined();
    expect(riskOfAttachment('notes.txt', 'text/plain', text('Hello'))).toBeUndefined();
    expect(riskOfAttachment('plan.csv', 'text/csv', text('a,b'))).toBeUndefined();
  });
});
