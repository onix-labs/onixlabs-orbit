import type { ReadTextRequest } from '@shared/browser/read-text-request';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PageTextReader } from './page-text-reader';
import type { PageTextResult } from './page-text-result';
import { PageTextSender } from './page-text-sender';

class RecordingSender extends PageTextSender {
  public readonly sent: Array<ReadTextRequest> = [];
  public isOpen: boolean = true;

  public send(_contentsId: number, request: ReadTextRequest): boolean {
    this.sent.push(request);
    return this.isOpen;
  }
}

const token: string = 'token-0123456789abcdef';

describe('PageTextReader', (): void => {
  afterEach((): void => {
    vi.useRealTimers();
  });

  it('answers with the text the page sent back with its token', async (): Promise<void> => {
    const sender: RecordingSender = new RecordingSender();
    const reader: PageTextReader = new PageTextReader(sender, (): string => token);
    const read: Promise<PageTextResult> = reader.read(7, 1000);
    expect(sender.sent).toEqual([{ token, maxLength: 1000 }]);
    reader.receive(
      { token, text: 'Hello', isTruncated: false },
      { senderId: 7, frameUrl: 'https://a.example/', isTopFrame: true },
    );
    await expect(read).resolves.toEqual({ text: 'Hello', isTruncated: false });
  });

  it('ignores an answer from another page or an embedded frame', async (): Promise<void> => {
    vi.useFakeTimers();
    const reader: PageTextReader = new PageTextReader(new RecordingSender(), (): string => token);
    const read: Promise<PageTextResult> = reader.read(7, 1000);
    reader.receive(
      { token, text: 'Forged', isTruncated: false },
      { senderId: 8, frameUrl: undefined, isTopFrame: true },
    );
    reader.receive(
      { token, text: 'Framed', isTruncated: false },
      { senderId: 7, frameUrl: undefined, isTopFrame: false },
    );
    const failed: Promise<void> = expect(read).rejects.toThrow('in time');
    await vi.advanceTimersByTimeAsync(4000);
    await failed;
  });

  it('fails at once for a page that is not open', async (): Promise<void> => {
    const sender: RecordingSender = new RecordingSender();
    sender.isOpen = false;
    await expect(new PageTextReader(sender, (): string => token).read(7, 10)).rejects.toThrow('not open');
  });
});
