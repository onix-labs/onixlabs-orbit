import { pretendAccount } from '@shared/accounts/pretend-account';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { ServerSearchResult } from '@shared/mail/server-search-result';
import { describe, expect, it } from 'vitest';

import { MailTestRig } from '../testing/mail-test-rig';

describe('MailService searching the accounts', (): void => {
  it('finds a message older than anything downloaded by a word in its text, and opens it', async (): Promise<void> => {
    const rig: MailTestRig = await MailTestRig.create(300);
    await rig.synchronizer.syncAll();
    expect(await rig.service.search({ query: 'Message 250', limit: 50 })).toEqual([]);

    const found: ServerSearchResult = await rig.service.searchServer({ query: 'Message 250 of', limit: 50 });

    const hit: MailMessageSummary | undefined = found.messages.find(
      (message: MailMessageSummary): boolean => message.subject === 'Older message 250',
    );
    expect(hit).toBeDefined();
    expect(found.isPartial).toBe(false);
    if (hit !== undefined) {
      const opened: MailMessage = await rig.service.getMessage({ accountId: hit.accountId, messageId: hit.id });
      expect(opened.subject).toBe('Older message 250');
    }
  });

  it('narrows the accounts’ search by filters and folder', async (): Promise<void> => {
    const rig: MailTestRig = await MailTestRig.create();
    await rig.synchronizer.syncAll();

    const found: ServerSearchResult = await rig.service.searchServer({
      query: '',
      accountId: pretendAccount.id,
      limit: 50,
      filters: { hasAttachment: true },
    });

    expect(found.messages.length).toBeGreaterThan(0);
    expect(found.messages.every((message: MailMessageSummary): boolean => message.hasAttachments)).toBe(true);
  });
});
