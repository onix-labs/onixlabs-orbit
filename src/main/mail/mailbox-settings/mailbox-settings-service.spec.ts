import type { Account } from '@shared/accounts/account';
import { AccountCapability } from '@shared/accounts/account-capability';
import { AccountProvider } from '@shared/accounts/account-provider';
import { pretendAccount } from '@shared/accounts/pretend-account';
import type { ActiveAutoReply } from '@shared/mail/mailbox-settings/active-auto-reply';
import type { AutoReply } from '@shared/mail/mailbox-settings/auto-reply';
import { AutoReplyAudience } from '@shared/mail/mailbox-settings/auto-reply-audience';
import type { AutoReplyLoad } from '@shared/mail/mailbox-settings/auto-reply-load';
import { AutoReplyState } from '@shared/mail/mailbox-settings/auto-reply-state';
import type { MailRuleDraft } from '@shared/mail/mailbox-settings/mail-rule-draft';
import type { MailRulesLoad } from '@shared/mail/mailbox-settings/mail-rules-load';
import { MailboxSettingsOutcome } from '@shared/mail/mailbox-settings/mailbox-settings-outcome';
import type { MailboxSettingsResult } from '@shared/mail/mailbox-settings/mailbox-settings-result';
import { MailboxSettingsStatus } from '@shared/mail/mailbox-settings/mailbox-settings-status';
import { beforeEach, describe, expect, it } from 'vitest';

import { gmailSettingsScope } from '../../accounts/oauth/gmail-settings-scope';
import { mailboxSettingsScope } from '../../accounts/oauth/mailbox-settings-scope';
import { HttpClient } from '../../net/http-client';
import type { HttpRequest } from '../../net/http-request';
import type { HttpResponse } from '../../net/http-response';
import { asAccountId } from '../../testing/as-account-id';
import { asFolderId } from '../../testing/as-folder-id';
import { createSilentLogger } from '../../testing/create-silent-logger';
import { MailboxSettingsFactory } from './mailbox-settings-factory';
import { MailboxSettingsService } from './mailbox-settings-service';
import { FakeGmailSettingsServer } from './testing/fake-gmail-settings-server';
import { FakeOutlookSettingsServer } from './testing/fake-outlook-settings-server';
import { ScopedAccountDirectory } from './testing/scoped-account-directory';

const outlook: Account = {
  id: asAccountId('account-outlook'),
  provider: AccountProvider.Microsoft,
  email: 'ada@outlook.example',
  displayName: 'Ada',
  capabilities: [AccountCapability.Mail],
};
const gmail: Account = {
  id: asAccountId('account-gmail'),
  provider: AccountProvider.Google,
  email: 'ada@gmail.example',
  displayName: 'Ada',
  capabilities: [AccountCapability.Mail],
};
const imap: Account = {
  id: asAccountId('account-imap'),
  provider: AccountProvider.Imap,
  email: 'ada@fastmail.example',
  displayName: 'Ada',
  capabilities: [AccountCapability.Mail],
};
const away: AutoReply = {
  state: AutoReplyState.On,
  message: 'Away until January.',
  audience: AutoReplyAudience.Everyone,
};
const receipts: MailRuleDraft = {
  name: 'Receipts',
  isEnabled: true,
  conditions: { from: 'shop@example.com', hasAttachment: false },
  actions: {
    moveToFolderId: asFolderId('Label_7'),
    markRead: false,
    flag: false,
    delete: false,
    stopProcessing: false,
  },
};

/** Sends Graph's requests to one fake and Gmail's to the other, as the real network would. */
class TwoServers extends HttpClient {
  public constructor(
    private readonly outlook: FakeOutlookSettingsServer,
    private readonly gmail: FakeGmailSettingsServer,
  ) {
    super();
  }

  public async send(request: HttpRequest): Promise<HttpResponse> {
    return request.url.startsWith('https://graph.microsoft.com/')
      ? this.outlook.send(request)
      : this.gmail.send(request);
  }
}

describe('MailboxSettingsService', (): void => {
  let outlookServer: FakeOutlookSettingsServer;
  let gmailServer: FakeGmailSettingsServer;
  let directory: ScopedAccountDirectory;
  let now: number;
  let service: MailboxSettingsService;

  beforeEach((): void => {
    outlookServer = new FakeOutlookSettingsServer();
    gmailServer = new FakeGmailSettingsServer();
    directory = new ScopedAccountDirectory([outlook, gmail, imap, pretendAccount]);
    now = Date.parse('2026-12-24T12:00:00Z');
    service = new MailboxSettingsService(
      directory,
      new MailboxSettingsFactory(new TwoServers(outlookServer, gmailServer), directory),
      createSilentLogger(),
      (): number => now,
    );
  });

  it('asks an Outlook account without mailbox settings to reconnect, without calling Graph', async (): Promise<void> => {
    directory.ungrantedScopes.add(mailboxSettingsScope);

    const load: AutoReplyLoad = await service.getAutoReply(outlook.id);
    const saved: MailboxSettingsResult = await service.saveRule({ accountId: outlook.id, rule: receipts });

    expect(load.status).toBe(MailboxSettingsStatus.NeedsPermission);
    expect(saved.outcome).toBe(MailboxSettingsOutcome.NeedsPermission);
    expect(outlookServer.sent).toHaveLength(0);
  });

  it('turns an Outlook reply on and reads it back', async (): Promise<void> => {
    const saved: MailboxSettingsResult = await service.saveAutoReply({ accountId: outlook.id, autoReply: away });
    const load: AutoReplyLoad = await service.getAutoReply(outlook.id);

    expect(saved.outcome).toBe(MailboxSettingsOutcome.Saved);
    expect(load).toMatchObject({
      status: MailboxSettingsStatus.Ready,
      hasExternalMessage: true,
      hasSubject: false,
      needsPermissionToChange: false,
      autoReply: { state: AutoReplyState.On, message: 'Away until January.', externalMessage: 'Away until January.' },
    });
  });

  it('reads a Gmail reply with the mail scope alone, but asks to reconnect to change it', async (): Promise<void> => {
    directory.ungrantedScopes.add(gmailSettingsScope);
    gmailServer.vacation = { enableAutoReply: true, responseBodyPlainText: 'Away.' };

    const load: AutoReplyLoad = await service.getAutoReply(gmail.id);
    const saved: MailboxSettingsResult = await service.saveAutoReply({ accountId: gmail.id, autoReply: away });

    expect(load).toMatchObject({
      status: MailboxSettingsStatus.Ready,
      needsPermissionToChange: true,
      hasSubject: true,
    });
    expect(saved.outcome).toBe(MailboxSettingsOutcome.NeedsPermission);
    expect(gmailServer.vacation).toEqual({ enableAutoReply: true, responseBodyPlainText: 'Away.' });
  });

  it('asks to reconnect when Gmail refuses a change the account’s record says it may make', async (): Promise<void> => {
    gmailServer.canChange = false;

    const saved: MailboxSettingsResult = await service.saveRule({ accountId: gmail.id, rule: receipts });

    expect(saved.outcome).toBe(MailboxSettingsOutcome.NeedsPermission);
  });

  it('refuses a rule that matches nothing, before asking the service', async (): Promise<void> => {
    const saved: MailboxSettingsResult = await service.saveRule({
      accountId: gmail.id,
      rule: { ...receipts, conditions: { from: '  ', hasAttachment: false } },
    });

    expect(saved).toMatchObject({ outcome: MailboxSettingsOutcome.Refused });
    expect(saved.message).toContain('what the rule matches');
    expect(gmailServer.filters).toHaveLength(0);
  });

  it('refuses a scheduled reply with no end', async (): Promise<void> => {
    const saved: MailboxSettingsResult = await service.saveAutoReply({
      accountId: outlook.id,
      autoReply: { ...away, state: AutoReplyState.Scheduled, startsAt: '2026-12-24T00:00:00.000Z' },
    });

    expect(saved.outcome).toBe(MailboxSettingsOutcome.Refused);
    expect(outlookServer.sent).toHaveLength(0);
  });

  it('blocks a sender with a Gmail filter that bins their mail', async (): Promise<void> => {
    const result: MailboxSettingsResult = await service.blockSender({
      accountId: gmail.id,
      address: 'spam@example.com',
    });
    const load: MailRulesLoad = await service.listRules(gmail.id);

    expect(result.outcome).toBe(MailboxSettingsOutcome.Saved);
    expect(gmailServer.filters[0]).toMatchObject({
      criteria: { from: 'spam@example.com' },
      action: { addLabelIds: ['TRASH'], removeLabelIds: ['UNREAD'] },
    });
    expect(load.rules[0]).toMatchObject({ isEditable: true, actions: { delete: true } });
  });

  it('blocks a sender with an Outlook rule that deletes their mail and stops there', async (): Promise<void> => {
    await service.blockSender({ accountId: outlook.id, address: 'spam@example.com' });

    expect(outlookServer.rules[0]).toMatchObject({
      displayName: 'Block spam@example.com',
      conditions: { fromAddresses: [{ emailAddress: { address: 'spam@example.com' } }] },
      actions: { delete: true, markAsRead: true, stopProcessingRules: true },
    });
  });

  it('lists the replies answering mail now, reading each at most every ten minutes', async (): Promise<void> => {
    outlookServer.automaticReplies = { status: 'alwaysEnabled', internalReplyMessage: 'Away' };
    gmailServer.vacation = {
      enableAutoReply: true,
      responseBodyPlainText: 'Away',
      startTime: String(Date.parse('2027-01-01T00:00:00Z')),
      endTime: String(Date.parse('2027-01-08T00:00:00Z')),
    };

    const first: ReadonlyArray<ActiveAutoReply> = await service.listActiveAutoReplies();
    now += 60_000;
    const second: ReadonlyArray<ActiveAutoReply> = await service.listActiveAutoReplies();

    expect(first).toEqual([{ accountId: outlook.id, email: outlook.email, endsAt: undefined }]);
    expect(second).toEqual(first);
    expect(outlookServer.sent).toHaveLength(1);
    expect(gmailServer.sent).toHaveLength(1);
  });

  it('leaves an Outlook account without the permission out of the banner, quietly', async (): Promise<void> => {
    directory.ungrantedScopes.add(mailboxSettingsScope);
    outlookServer.automaticReplies = { status: 'alwaysEnabled', internalReplyMessage: 'Away' };

    await expect(service.listActiveAutoReplies()).resolves.toEqual([]);
    expect(outlookServer.sent).toHaveLength(0);
  });

  it('says a mail server account has no settings Orbit can reach', async (): Promise<void> => {
    await expect(service.listRules(imap.id)).resolves.toMatchObject({ status: MailboxSettingsStatus.Unsupported });
    await expect(service.blockSender({ accountId: imap.id, address: 'spam@example.com' })).resolves.toMatchObject({
      outcome: MailboxSettingsOutcome.Refused,
    });
  });

  it('keeps the pretend inbox’s reply and rules while Orbit runs', async (): Promise<void> => {
    await service.saveAutoReply({ accountId: pretendAccount.id, autoReply: away });
    await service.saveRule({
      accountId: pretendAccount.id,
      rule: { ...receipts, actions: { ...receipts.actions, flag: true } },
    });

    await expect(service.listActiveAutoReplies()).resolves.toEqual([
      { accountId: pretendAccount.id, email: pretendAccount.email, endsAt: undefined },
    ]);
    await expect(service.listRules(pretendAccount.id)).resolves.toMatchObject({
      rules: [{ name: 'Receipts', actions: { flag: true } }],
    });
  });
});
