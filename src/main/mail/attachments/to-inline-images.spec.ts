import type { InlineImage } from '@shared/mail/inline-image';
import { inlineImageSchema } from '@shared/mail/inline-image-schema';
import { pretendAccount } from '@shared/accounts/pretend-account';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { describe, expect, it } from 'vitest';

import { MailTestRig } from '../../testing/mail-test-rig';
import { inlinePictureLimits } from '../providers/inline-picture-limits';
import { toInlineImages } from './to-inline-images';

const png: Uint8Array = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);

describe('toInlineImages', (): void => {
  it('shows a real PNG as a data address', (): void => {
    const pictures: ReadonlyArray<InlineImage> = toInlineImages([{ contentId: 'logo@x', bytes: png }]);
    expect(pictures).toHaveLength(1);
    expect(pictures[0]?.dataUrl.startsWith('data:image/png;base64,')).toBe(true);
    expect(inlineImageSchema.safeParse(pictures[0]).success).toBe(true);
  });

  it('refuses an SVG with a script, even one named as a PNG', (): void => {
    const svg: Uint8Array = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    expect(toInlineImages([{ contentId: 'chart.png@x', bytes: svg }])).toEqual([]);
  });

  it('refuses a picture over the size limit, and stops at the total', (): void => {
    const big: Uint8Array = new Uint8Array(inlinePictureLimits.eachBytes + 1);
    big.set(png);
    expect(toInlineImages([{ contentId: 'big@x', bytes: big }])).toEqual([]);

    const large: Uint8Array = new Uint8Array(inlinePictureLimits.eachBytes);
    large.set(png);
    const many: ReadonlyArray<InlineImage> = toInlineImages(
      Array.from({ length: 6 }, (_unused: unknown, index: number): { contentId: string; bytes: Uint8Array } => ({
        contentId: `p${String(index)}@x`,
        bytes: large,
      })),
    );
    expect(many.length).toBe(Math.floor(inlinePictureLimits.totalBytes / inlinePictureLimits.eachBytes));
  });

  it('the data address check turns away anything but a base64 picture', (): void => {
    expect(inlineImageSchema.safeParse({ contentId: 'x', dataUrl: 'data:image/svg+xml;base64,PHN2Zz4=' }).success).toBe(
      false,
    );
    expect(inlineImageSchema.safeParse({ contentId: 'x', dataUrl: 'https://tracker.example/p.png' }).success).toBe(
      false,
    );
  });
});

describe('MailService.inlineImages', (): void => {
  it('gives the kickoff message its screenshot, from the message itself', async (): Promise<void> => {
    const rig: MailTestRig = await MailTestRig.create();
    await rig.synchronizer.syncAll();
    const kickoff: MailMessageSummary | undefined = (await rig.service.search({ query: 'kickoff', limit: 5 })).find(
      (message: MailMessageSummary): boolean => message.subject === 'Project kickoff on Monday',
    );
    if (kickoff === undefined) {
      throw new Error('No kickoff message.');
    }

    const pictures: ReadonlyArray<InlineImage> = await rig.service.inlineImages({
      accountId: pretendAccount.id,
      messageId: kickoff.id,
    });

    expect(pictures.map((picture: InlineImage): string => picture.contentId)).toEqual([
      'sprint-plan@northwind.example',
    ]);
  });
});
