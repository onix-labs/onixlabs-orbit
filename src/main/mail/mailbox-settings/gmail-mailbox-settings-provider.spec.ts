import type { AccountId } from '@shared/accounts/account-id';
import type { AutoReply } from '@shared/mail/mailbox-settings/auto-reply';
import { AutoReplyAudience } from '@shared/mail/mailbox-settings/auto-reply-audience';
import { AutoReplyState } from '@shared/mail/mailbox-settings/auto-reply-state';
import type { MailRule } from '@shared/mail/mailbox-settings/mail-rule';
import type { MailRuleDraft } from '@shared/mail/mailbox-settings/mail-rule-draft';
import { beforeEach, describe, expect, it } from 'vitest';

import { AccessTokenSource } from '../../accounts/access-token-source';
import { HttpMethod } from '../../net/http-method';
import type { HttpRequest } from '../../net/http-request';
import { asAccountId } from '../../testing/as-account-id';
import { asFolderId } from '../../testing/as-folder-id';
import { asRuleId } from '../../testing/as-rule-id';
import { MailboxPermissionMissingError } from '../errors/mailbox-permission-missing-error';
import { GmailClient } from '../gmail/gmail-client';
import { GmailMailboxSettingsProvider } from './gmail-mailbox-settings-provider';
import { MailRuleInvalidError } from './mail-rule-invalid-error';
import { FakeGmailSettingsServer } from './testing/fake-gmail-settings-server';

class FixedTokens extends AccessTokenSource {
  public async getAccessToken(_accountId: AccountId, _scopes: ReadonlyArray<string>): Promise<string> {
    return Promise.resolve('gmail-token');
  }
}

const draft: MailRuleDraft = {
  name: '',
  isEnabled: true,
  conditions: { from: 'shop@example.com', hasAttachment: true },
  actions: { moveToFolderId: asFolderId('Label_7'), markRead: true, flag: true, delete: false, stopProcessing: false },
};

describe('GmailMailboxSettingsProvider', (): void => {
  let server: FakeGmailSettingsServer;
  let provider: GmailMailboxSettingsProvider;

  beforeEach((): void => {
    server = new FakeGmailSettingsServer();
    provider = new GmailMailboxSettingsProvider(
      new GmailClient(server, new FixedTokens(), asAccountId('account-gmail')),
    );
  });

  it('reads a scheduled vacation reply for contacts only', async (): Promise<void> => {
    server.vacation = {
      enableAutoReply: true,
      responseSubject: 'Away',
      responseBodyPlainText: 'Back on the 4th.',
      restrictToContacts: true,
      startTime: String(Date.parse('2026-12-21T00:00:00Z')),
      endTime: String(Date.parse('2027-01-04T00:00:00Z')),
    };

    const reply: AutoReply = await provider.getAutoReply();

    expect(reply).toEqual({
      state: AutoReplyState.Scheduled,
      startsAt: '2026-12-21T00:00:00.000Z',
      endsAt: '2027-01-04T00:00:00.000Z',
      message: 'Back on the 4th.',
      subject: 'Away',
      audience: AutoReplyAudience.Contacts,
    });
  });

  it('turns the reply on with no dates, clearing any old ones', async (): Promise<void> => {
    await provider.saveAutoReply({
      state: AutoReplyState.On,
      startsAt: '2026-12-21T00:00:00.000Z',
      message: 'Away.',
      subject: 'Out',
      audience: AutoReplyAudience.Everyone,
    });

    expect(server.vacation).toEqual({
      enableAutoReply: true,
      responseSubject: 'Out',
      responseBodyPlainText: 'Away.',
      restrictToContacts: false,
      restrictToDomain: false,
    });
  });

  it('reads filters as rules, and one with a search Orbit doesn’t edit read-only', async (): Promise<void> => {
    server.filters = [
      {
        id: 'filter-move',
        criteria: { from: 'shop@example.com', hasAttachment: true },
        action: { addLabelIds: ['Label_7', 'STARRED'], removeLabelIds: ['INBOX', 'UNREAD'] },
      },
      { id: 'filter-label', criteria: { subject: 'invoice' }, action: { addLabelIds: ['Label_8'] } },
      { id: 'filter-query', criteria: { query: 'larger:5M' }, action: { addLabelIds: ['TRASH'] } },
    ];

    const rules: ReadonlyArray<MailRule> = await provider.listRules();

    expect(rules[0]).toMatchObject({
      isEditable: true,
      conditions: { from: 'shop@example.com', hasAttachment: true },
      actions: { moveToFolderId: 'Label_7', markRead: true, flag: true, delete: false },
    });
    expect(rules[1]).toMatchObject({ isEditable: true, actions: { labelId: 'Label_8' } });
    expect(rules[1]?.actions.moveToFolderId).toBeUndefined();
    expect(rules[2]).toMatchObject({ isEditable: false, actions: { delete: true } });
    expect(rules[2]?.summary).toBe('Also uses words to search for.');
  });

  it('makes a filter that labels, skips the inbox, stars and marks read', async (): Promise<void> => {
    await provider.createRule(draft);

    expect(server.filters).toEqual([
      {
        id: 'filter-1',
        criteria: { from: 'shop@example.com', hasAttachment: true },
        action: { addLabelIds: ['Label_7', 'STARRED'], removeLabelIds: ['INBOX', 'UNREAD'] },
      },
    ]);
  });

  it('changes a filter by adding the new one before deleting the old', async (): Promise<void> => {
    await provider.createRule(draft);

    await provider.updateRule(asRuleId('filter-1'), {
      ...draft,
      conditions: { to: 'me@example.com', hasAttachment: false },
    });

    expect(server.filters.map((filter: Readonly<Record<string, unknown>>): unknown => filter['id'])).toEqual([
      'filter-2',
    ]);
    expect(
      server.sent
        .map((request: HttpRequest): string => request.method)
        .filter((method: string): boolean => method !== 'GET'),
    ).toEqual([HttpMethod.Post, HttpMethod.Post, HttpMethod.Delete]);
  });

  it('explains that forwarding needs a confirmed address', async (): Promise<void> => {
    const forwarding: Promise<void> = provider.createRule({
      ...draft,
      actions: { ...draft.actions, forwardTo: 'kim@example.com' },
    });

    await expect(forwarding).rejects.toBeInstanceOf(MailRuleInvalidError);
    await expect(forwarding).rejects.toThrow(/Forwarding/);
  });

  it('says a permission is missing when Gmail finds the scope insufficient', async (): Promise<void> => {
    server.canChange = false;

    await expect(provider.createRule(draft)).rejects.toBeInstanceOf(MailboxPermissionMissingError);
    await expect(provider.listRules()).resolves.toEqual([]);
  });
});
