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
import { GraphClient } from '../graph/graph-client';
import { GraphMailboxSettingsProvider } from './graph-mailbox-settings-provider';
import { MailRuleInvalidError } from './mail-rule-invalid-error';
import { FakeOutlookSettingsServer } from './testing/fake-outlook-settings-server';
import type { JsonRecord } from './testing/json-record';
import { readJsonRecord } from './testing/read-json-record';

class FixedTokens extends AccessTokenSource {
  public async getAccessToken(_accountId: AccountId, _scopes: ReadonlyArray<string>): Promise<string> {
    return Promise.resolve('graph-token');
  }
}

const draft: MailRuleDraft = {
  name: 'Receipts',
  isEnabled: true,
  conditions: { from: 'shop@example.com', subjectContains: 'receipt', hasAttachment: false },
  actions: {
    moveToFolderId: asFolderId('folder-receipts'),
    markRead: true,
    flag: false,
    delete: false,
    stopProcessing: true,
  },
};

function lastBody(server: FakeOutlookSettingsServer, method: HttpMethod): JsonRecord {
  const request: HttpRequest | undefined = server.sent
    .filter((each: HttpRequest): boolean => each.method === method)
    .at(-1);
  return readJsonRecord(request?.body);
}

describe('GraphMailboxSettingsProvider', (): void => {
  let server: FakeOutlookSettingsServer;
  let provider: GraphMailboxSettingsProvider;

  beforeEach((): void => {
    server = new FakeOutlookSettingsServer();
    provider = new GraphMailboxSettingsProvider(
      new GraphClient(server, new FixedTokens(), asAccountId('account-outlook')),
    );
  });

  it('reads a scheduled reply in the mailbox’s own time zone, as plain text', async (): Promise<void> => {
    server.automaticReplies = {
      status: 'scheduled',
      externalAudience: 'contactsOnly',
      scheduledStartDateTime: { dateTime: '2026-12-21T09:00:00.0000000', timeZone: 'Pacific Standard Time' },
      scheduledEndDateTime: { dateTime: '2027-01-04T09:00:00.0000000', timeZone: 'UTC' },
      internalReplyMessage: '<html><body><p>Away until January.</p><p>Ask Sam &amp; Kim.</p></body></html>',
      externalReplyMessage: '<div>Away.</div>',
    };

    const reply: AutoReply = await provider.getAutoReply();

    expect(reply).toMatchObject({
      state: AutoReplyState.Scheduled,
      startsAt: '2026-12-21T17:00:00.000Z',
      endsAt: '2027-01-04T09:00:00.000Z',
      externalMessage: 'Away.',
      audience: AutoReplyAudience.Contacts,
    });
    expect(reply.message).toContain('Away until January.');
    expect(reply.message).toContain('Ask Sam & Kim.');
  });

  it('saves a reply with its times in UTC and its lines kept, escaping what it was given', async (): Promise<void> => {
    await provider.saveAutoReply({
      state: AutoReplyState.Scheduled,
      startsAt: '2026-12-21T09:00:00.000Z',
      endsAt: '2027-01-04T09:00:00.000Z',
      message: 'Away.\nBack <soon>.',
      audience: AutoReplyAudience.Organisation,
    });

    expect(lastBody(server, HttpMethod.Patch)).toEqual({
      automaticRepliesSetting: {
        status: 'scheduled',
        externalAudience: 'none',
        internalReplyMessage: 'Away.<br>Back &lt;soon&gt;.',
        externalReplyMessage: 'Away.<br>Back &lt;soon&gt;.',
        scheduledStartDateTime: { dateTime: '2026-12-21T09:00:00', timeZone: 'UTC' },
        scheduledEndDateTime: { dateTime: '2027-01-04T09:00:00', timeZone: 'UTC' },
      },
    });
  });

  it('lists rules in order, and shows one with parts Orbit doesn’t edit read-only', async (): Promise<void> => {
    server.rules = [
      {
        id: 'rule-b',
        displayName: 'Newsletters',
        sequence: 2,
        isEnabled: false,
        conditions: { bodyContains: ['unsubscribe'] },
        exceptions: { fromAddresses: [{ emailAddress: { address: 'boss@example.com' } }] },
        actions: { markImportance: 'low', stopProcessingRules: true },
      },
      {
        id: 'rule-a',
        displayName: 'Receipts',
        sequence: 1,
        isEnabled: true,
        conditions: {
          fromAddresses: [{ emailAddress: { name: 'Shop', address: 'shop@example.com' } }],
          subjectContains: ['receipt'],
          hasAttachments: null,
        },
        actions: { moveToFolder: 'folder-receipts', markAsRead: true, stopProcessingRules: false },
      },
    ];

    const rules: ReadonlyArray<MailRule> = await provider.listRules();

    expect(rules.map((rule: MailRule): string => rule.name)).toEqual(['Receipts', 'Newsletters']);
    expect(rules[0]).toMatchObject({
      isEditable: true,
      isEnabled: true,
      conditions: { from: 'shop@example.com', subjectContains: 'receipt', hasAttachment: false },
      actions: { moveToFolderId: 'folder-receipts', markRead: true, delete: false },
      summary: '',
    });
    expect(rules[1]).toMatchObject({ isEditable: false, isEnabled: false });
    expect(rules[1]?.summary).toBe('Also uses body contains, mark importance, exceptions.');
  });

  it('adds a rule after the others, naming only what it uses', async (): Promise<void> => {
    server.rules = [{ id: 'rule-a', displayName: 'Old', sequence: 4, conditions: {}, actions: { delete: true } }];

    await provider.createRule(draft);

    expect(lastBody(server, HttpMethod.Post)).toEqual({
      displayName: 'Receipts',
      isEnabled: true,
      sequence: 5,
      conditions: { fromAddresses: [{ emailAddress: { address: 'shop@example.com' } }], subjectContains: ['receipt'] },
      actions: { stopProcessingRules: true, moveToFolder: 'folder-receipts', markAsRead: true },
    });
  });

  it('clears what the user took out of a rule when it changes', async (): Promise<void> => {
    await provider.createRule(draft);

    await provider.updateRule(asRuleId('rule-1'), {
      ...draft,
      conditions: { hasAttachment: true },
      actions: { markRead: false, flag: false, delete: true, stopProcessing: false },
    });

    expect(lastBody(server, HttpMethod.Patch)).toMatchObject({
      conditions: { fromAddresses: [], sentToAddresses: [], subjectContains: [], hasAttachments: true },
      actions: { moveToFolder: null, markAsRead: false, delete: true, forwardTo: [], stopProcessingRules: false },
    });
  });

  it('refuses a sender that isn’t a whole address before asking Outlook', async (): Promise<void> => {
    await expect(
      provider.createRule({ ...draft, conditions: { from: 'example.com', hasAttachment: false } }),
    ).rejects.toBeInstanceOf(MailRuleInvalidError);
    expect(server.sent.filter((request: HttpRequest): boolean => request.method === HttpMethod.Post)).toHaveLength(0);
  });

  it('says a permission is missing when Graph denies access', async (): Promise<void> => {
    server.isGranted = false;

    await expect(provider.getAutoReply()).rejects.toBeInstanceOf(MailboxPermissionMissingError);
  });
});
