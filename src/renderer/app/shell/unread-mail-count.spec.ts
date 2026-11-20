import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { describe, expect, it } from 'vitest';

import { PreviewOrbitBridge } from '../core/platform/preview-orbit-bridge';
import { UnreadMailCount } from './unread-mail-count';

describe('UnreadMailCount', (): void => {
  it('follows the unread count as mail changes', async (): Promise<void> => {
    const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
    const unread: UnreadMailCount = new UnreadMailCount(bridge);
    await unread.start();
    const before: number = unread.count();
    expect(before).toBeGreaterThan(0);
    const first: MailMessageSummary | undefined = (await bridge.mail.listMessages({ limit: 50 })).find(
      (candidate: MailMessageSummary): boolean => !candidate.isRead,
    );
    if (first === undefined) {
      throw new Error('Nothing unread.');
    }
    await bridge.mail.markRead({ accountId: first.accountId, messageId: first.id, isRead: true });
    expect(unread.count()).toBe(before - 1);
  });
});
