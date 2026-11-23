import { isStagedAttachmentId } from '@shared/mail/is-staged-attachment-id';
import type { StagedAttachment } from '@shared/mail/staged-attachment';
import type { StagedAttachmentId } from '@shared/mail/staged-attachment-id';
import { beforeEach, describe, expect, it } from 'vitest';

import { MailAttachmentsTooLargeError } from '../errors/mail-attachments-too-large-error';
import { StagedAttachmentMissingError } from '../errors/staged-attachment-missing-error';
import { AttachmentStaging } from './attachment-staging';
import { createStagedAttachmentId } from './create-staged-attachment-id';
import type { OutgoingAttachment } from './outgoing-attachment';

function staged(value: string): StagedAttachmentId {
  if (!isStagedAttachmentId(value)) {
    throw new Error(value);
  }
  return value;
}

describe('AttachmentStaging', (): void => {
  let now: number;
  let staging: AttachmentStaging;

  beforeEach((): void => {
    now = 1_000;
    staging = new AttachmentStaging(createStagedAttachmentId, (): number => now);
  });

  it('keeps a file and hands it back by its id', (): void => {
    const added: StagedAttachment = staging.stage({
      name: 'report.pdf',
      contentType: 'application/pdf',
      bytes: new Uint8Array([1, 2, 3]),
    });

    expect(added).toMatchObject({ name: 'report.pdf', contentType: 'application/pdf', size: 3 });
    expect(staging.resolve([added.id])).toEqual([
      { name: 'report.pdf', contentType: 'application/pdf', bytes: new Uint8Array([1, 2, 3]) },
    ]);
  });

  it('makes a name safe, so it can never point into a folder', (): void => {
    expect(staging.stage({ name: '../../etc/passwd', contentType: 'text/plain', bytes: new Uint8Array() }).name).toBe(
      '_.._etc_passwd',
    );
  });

  it('refuses a content type that could carry a header', (): void => {
    const added: StagedAttachment = staging.stage({
      name: 'a.txt',
      contentType: 'text/plain\r\nBcc: spy@example.com',
      bytes: new Uint8Array(),
    });

    expect(added.contentType).toBe('application/octet-stream');
  });

  it('copies the bytes, so changing the window’s buffer afterwards changes nothing sent', (): void => {
    const bytes: Uint8Array = new Uint8Array([1, 2, 3]);
    const added: StagedAttachment = staging.stage({ name: 'a.bin', contentType: 'application/octet-stream', bytes });

    bytes[0] = 9;

    expect(staging.resolve([added.id])[0]?.bytes[0]).toBe(1);
  });

  it('refuses an id it never gave out, and one already released', (): void => {
    const added: StagedAttachment = staging.stage({ name: 'a', contentType: 'text/plain', bytes: new Uint8Array() });
    staging.release([added.id]);

    expect((): ReadonlyArray<OutgoingAttachment> => staging.resolve([added.id])).toThrow(StagedAttachmentMissingError);
    expect((): ReadonlyArray<OutgoingAttachment> => staging.resolve([staged(`staged-${'0'.repeat(32)}`)])).toThrow(
      StagedAttachmentMissingError,
    );
  });

  it('lets go of files kept for more than a day', (): void => {
    const added: StagedAttachment = staging.stage({ name: 'a', contentType: 'text/plain', bytes: new Uint8Array() });
    now += 25 * 60 * 60_000;

    expect((): ReadonlyArray<OutgoingAttachment> => staging.resolve([added.id])).toThrow(StagedAttachmentMissingError);
  });

  it('refuses more than it can keep waiting at once', (): void => {
    const big: Uint8Array = new Uint8Array(150 * 1024 * 1024);
    staging.stage({ name: '1', contentType: 'text/plain', bytes: big });
    staging.stage({ name: '2', contentType: 'text/plain', bytes: big });
    staging.stage({ name: '3', contentType: 'text/plain', bytes: big });

    expect((): StagedAttachment => staging.stage({ name: '4', contentType: 'text/plain', bytes: big })).toThrow(
      MailAttachmentsTooLargeError,
    );
  });
});
