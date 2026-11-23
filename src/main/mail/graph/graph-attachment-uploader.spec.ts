import type { AccountId } from '@shared/accounts/account-id';
import { beforeEach, describe, expect, it } from 'vitest';

import { AccessTokenSource } from '../../accounts/access-token-source';
import { HttpMethod } from '../../net/http-method';
import type { HttpRequest } from '../../net/http-request';
import { ScriptedHttpClient } from '../../net/scripted-http-client';
import { UnexpectedResponseError } from '../../net/unexpected-response-error';
import { asAccountId } from '../../testing/as-account-id';
import { asMessageId } from '../../testing/as-message-id';
import { GraphAttachmentUploader } from './graph-attachment-uploader';
import { GraphClient } from './graph-client';

class FixedTokens extends AccessTokenSource {
  public async getAccessToken(_accountId: AccountId, _scopes: ReadonlyArray<string>): Promise<string> {
    return Promise.resolve('graph-token');
  }
}

describe('GraphAttachmentUploader', (): void => {
  let http: ScriptedHttpClient;
  let uploader: GraphAttachmentUploader;

  beforeEach((): void => {
    http = new ScriptedHttpClient();
    uploader = new GraphAttachmentUploader(
      new GraphClient(http, new FixedTokens(), asAccountId('account-outlook')),
      http,
    );
  });

  it('adds a small file in one request', async (): Promise<void> => {
    http.reply({ method: HttpMethod.Post, url: /draft-1\/attachments$/, status: 201, body: {} });

    await uploader.addAll(asMessageId('draft-1'), [
      { name: 'a.txt', contentType: 'text/plain', bytes: new TextEncoder().encode('Hello') },
    ]);

    expect(JSON.parse(http.sent[0]?.body ?? '{}')).toEqual({
      '@odata.type': '#microsoft.graph.fileAttachment',
      name: 'a.txt',
      contentType: 'text/plain',
      contentBytes: Buffer.from('Hello').toString('base64'),
    });
  });

  it('sends a large file in pieces, without the account’s token', async (): Promise<void> => {
    const size: number = 7 * 1024 * 1024;
    http
      .reply({
        method: HttpMethod.Post,
        url: /draft-1\/attachments\/createUploadSession$/,
        body: { uploadUrl: 'https://outlook.office.com/api/v2.0/upload/abc?authtoken=xyz' },
      })
      .reply({ method: HttpMethod.Put, url: /outlook\.office\.com/, status: 200, body: {}, repeat: true });

    await uploader.addAll(asMessageId('draft-1'), [
      { name: 'big.zip', contentType: 'application/zip', bytes: new Uint8Array(size) },
    ]);

    const pieces: ReadonlyArray<HttpRequest> = http.sentTo(/outlook\.office\.com/);
    expect(pieces.map((piece: HttpRequest): string | undefined => piece.headers['content-range'])).toEqual([
      `bytes 0-3276799/${String(size)}`,
      `bytes 3276800-6553599/${String(size)}`,
      `bytes 6553600-${String(size - 1)}/${String(size)}`,
    ]);
    expect(pieces.every((piece: HttpRequest): boolean => piece.headers['authorization'] === undefined)).toBe(true);
    expect(
      pieces.reduce((sum: number, piece: HttpRequest): number => sum + (piece.binaryBody?.byteLength ?? 0), 0),
    ).toBe(size);
  });

  it('refuses an upload address that is not Microsoft’s, sending none of the file', async (): Promise<void> => {
    http.reply({
      method: HttpMethod.Post,
      url: /createUploadSession$/,
      body: { uploadUrl: 'https://attacker.example/upload' },
    });

    await expect(
      uploader.addAll(asMessageId('draft-1'), [
        { name: 'big.zip', contentType: 'application/zip', bytes: new Uint8Array(4 * 1024 * 1024) },
      ]),
    ).rejects.toBeInstanceOf(UnexpectedResponseError);

    expect(http.sentTo(/attacker/)).toHaveLength(0);
  });
});
