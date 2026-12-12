import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { MessageLookup } from '@shared/mail/message-lookup';
import type { MessageRef } from '@shared/mail/message-ref';
import { beforeEach, describe, expect, it } from 'vitest';

import { asMessageId } from '../../testing/as-message-id';
import { MailTestRig } from '../../testing/mail-test-rig';
import { MessageLocator } from './message-locator';

describe('MessageLocator', (): void => {
  let rig: MailTestRig;
  let locator: MessageLocator;
  let message: MailMessageSummary;

  function lookupOf(summary: MailMessageSummary, messageId: string = summary.id): MessageLookup {
    return {
      accountId: summary.accountId,
      messageId: asMessageId(messageId),
      subject: summary.subject,
      from: summary.from.address.toUpperCase(),
      receivedAt: summary.receivedAt,
    };
  }

  beforeEach(async (): Promise<void> => {
    rig = await MailTestRig.create();
    await rig.synchronizer.syncAll();
    locator = new MessageLocator(rig.cache, rig.service);
    const first: MailMessageSummary | undefined = (await rig.service.listMessages({ limit: 100 })).find(
      (candidate: MailMessageSummary): boolean => candidate.subject.includes('Dinner'),
    );
    if (first === undefined) {
      throw new Error('No message about dinner.');
    }
    message = first;
  });

  it('finds a message by its id while it has it', async (): Promise<void> => {
    await expect(locator.locate(lookupOf(message))).resolves.toEqual({
      accountId: message.accountId,
      messageId: message.id,
    });
  });

  it('finds a message moved to another folder, which gave it another id', async (): Promise<void> => {
    const moved: MailMessageSummary = { ...message, id: asMessageId('moved-elsewhere-1') };
    await rig.cache.move(message, moved.id, { leavesAll: true, leaves: [], joins: [message.folderId] });

    const found: MessageRef | undefined = await locator.locate(lookupOf(message));

    expect(found).toEqual({ accountId: message.accountId, messageId: moved.id });
  });

  it('asks the account itself when the message is no longer kept here', async (): Promise<void> => {
    await rig.cache.delete(message);

    const found: MessageRef | undefined = await locator.locate(lookupOf(message, 'gone-away-1'));

    expect(found).toEqual({ accountId: message.accountId, messageId: message.id });
    expect(await rig.cache.getSummary(message.accountId, message.id)).toBeDefined();
  });

  it('finds nothing for a message that arrived at another moment', async (): Promise<void> => {
    const other: MessageLookup = {
      ...lookupOf(message, 'gone-away-2'),
      receivedAt: new Date(Date.parse(message.receivedAt) + 1000).toISOString(),
    };

    await expect(locator.locate(other)).resolves.toBeUndefined();
  });
});
