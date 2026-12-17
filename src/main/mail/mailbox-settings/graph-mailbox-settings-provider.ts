import { isEmailAddress } from '@shared/mail/is-email-address';
import { isMailFolderId } from '@shared/mail/is-mail-folder-id';
import { htmlToText } from '@shared/mail/html-to-text';
import type { AutoReply } from '@shared/mail/mailbox-settings/auto-reply';
import { AutoReplyAudience } from '@shared/mail/mailbox-settings/auto-reply-audience';
import { AutoReplyState } from '@shared/mail/mailbox-settings/auto-reply-state';
import { isMailRuleId } from '@shared/mail/mailbox-settings/is-mail-rule-id';
import type { MailRule } from '@shared/mail/mailbox-settings/mail-rule';
import type { MailRuleDraft } from '@shared/mail/mailbox-settings/mail-rule-draft';
import type { MailRuleFeatures } from '@shared/mail/mailbox-settings/mail-rule-features';
import type { MailRuleId } from '@shared/mail/mailbox-settings/mail-rule-id';

import { mailboxSettingsScope } from '../../accounts/oauth/mailbox-settings-scope';
import { UnexpectedResponseError } from '../../net/unexpected-response-error';
import type { GraphAutomaticRepliesDto } from '../graph/dto/graph-automatic-replies-dto';
import { graphAutomaticRepliesSchema } from '../graph/dto/graph-automatic-replies-schema';
import type { GraphMessageRuleDto } from '../graph/dto/graph-message-rule-dto';
import type { GraphMessageRulePageDto } from '../graph/dto/graph-message-rule-page-dto';
import { graphMessageRulePageSchema } from '../graph/dto/graph-message-rule-page-schema';
import type { GraphRecipientDto } from '../graph/dto/graph-recipient-dto';
import type { GraphRulePredicatesDto } from '../graph/dto/graph-rule-predicates-dto';
import type { GraphClient } from '../graph/graph-client';
import { cleanRuleText } from './clean-rule-text';
import { describeOtherParts } from './describe-other-parts';
import { graphDateTimeToInstant } from './graph-date-time-to-instant';
import { MailRuleInvalidError } from './mail-rule-invalid-error';
import { MailboxSettingsProvider } from './mailbox-settings-provider';
import { splitAddresses } from './split-addresses';
import { textToReplyHtml } from './text-to-reply-html';

const rulesPath: string = '/me/mailFolders/inbox/messageRules';
const graphTime: (iso: string) => string = (iso: string): string => iso.replace(/Z$/, '').replace(/\.\d+$/, '');

function addressesOf(recipients: ReadonlyArray<GraphRecipientDto>): string | undefined {
  const addresses: ReadonlyArray<string> = recipients
    .map((recipient: GraphRecipientDto): string => recipient.emailAddress?.address ?? '')
    .filter((address: string): boolean => address !== '');
  return addresses.length === 0 ? undefined : cleanRuleText(addresses.join(', '));
}

function recipientsOf(text: string | undefined, what: string): ReadonlyArray<GraphRecipientDto> {
  const addresses: ReadonlyArray<string> = splitAddresses(text);
  for (const address of addresses) {
    if (!isEmailAddress(address)) {
      throw new MailRuleInvalidError(
        `Outlook rules match whole addresses, such as sam@example.com: “${address}” in ${what} isn’t one.`,
      );
    }
  }
  return addresses.map((address: string): GraphRecipientDto => ({ emailAddress: { address } }));
}

function isEmpty(predicates: GraphRulePredicatesDto): boolean {
  return (
    predicates.fromAddresses.length === 0 &&
    predicates.sentToAddresses.length === 0 &&
    predicates.subjectContains.length === 0 &&
    !predicates.hasAttachments &&
    predicates.otherNames.length === 0
  );
}

/**
 * Outlook's out-of-office reply (`automaticRepliesSetting`) and inbox rules (`messageRules`),
 * through Microsoft Graph. Both need `MailboxSettings.ReadWrite`; Graph keeps rules on the inbox.
 */
export class GraphMailboxSettingsProvider extends MailboxSettingsProvider {
  public readonly hasAutoReplySubject: boolean = false;
  public readonly hasExternalAutoReply: boolean = true;
  public readonly ruleFeatures: MailRuleFeatures = {
    hasNames: true,
    canDisable: true,
    canStopProcessing: true,
    canFlag: false,
    canLabel: false,
  };
  // Rules read with MailboxSettings.Read at least; Mail.ReadWrite alone doesn't reach them.
  public readonly readScope: string | undefined = mailboxSettingsScope;
  public readonly changeScope: string | undefined = mailboxSettingsScope;

  public constructor(private readonly graph: GraphClient) {
    super();
  }

  public async getAutoReply(): Promise<AutoReply> {
    const dto: GraphAutomaticRepliesDto = await this.graph.get(
      '/me/mailboxSettings/automaticRepliesSetting',
      graphAutomaticRepliesSchema,
    );
    const message: string = htmlToText(dto.internalReplyMessage ?? '').slice(0, 8000);
    const external: string = htmlToText(dto.externalReplyMessage ?? '').slice(0, 8000);
    return {
      state: this.stateOf(dto.status),
      startsAt: graphDateTimeToInstant(dto.scheduledStartDateTime),
      endsAt: graphDateTimeToInstant(dto.scheduledEndDateTime),
      message,
      externalMessage: external === '' ? undefined : external,
      audience: this.audienceOf(dto.externalAudience),
    };
  }

  public async saveAutoReply(autoReply: AutoReply): Promise<void> {
    const external: string = autoReply.externalMessage ?? autoReply.message;
    await this.graph.patch('/me/mailboxSettings', {
      automaticRepliesSetting: {
        status: this.statusOf(autoReply.state),
        externalAudience: this.externalAudienceOf(autoReply.audience),
        internalReplyMessage: textToReplyHtml(autoReply.message),
        externalReplyMessage: textToReplyHtml(external),
        ...(autoReply.startsAt === undefined
          ? {}
          : { scheduledStartDateTime: { dateTime: graphTime(autoReply.startsAt), timeZone: 'UTC' } }),
        ...(autoReply.endsAt === undefined
          ? {}
          : { scheduledEndDateTime: { dateTime: graphTime(autoReply.endsAt), timeZone: 'UTC' } }),
      },
    });
  }

  public async listRules(): Promise<ReadonlyArray<MailRule>> {
    const rules: Array<MailRule> = [];
    for (const dto of await this.readRules()) {
      if (isMailRuleId(dto.id)) {
        rules.push(this.toRule(dto, dto.id));
      }
    }
    return rules;
  }

  public async createRule(rule: MailRuleDraft): Promise<void> {
    const sequences: ReadonlyArray<number> = (await this.readRules()).map(
      (dto: GraphMessageRuleDto): number => dto.sequence ?? 0,
    );
    await this.send(async (): Promise<void> =>
      this.graph.postWithoutAnswer(rulesPath, {
        ...this.bodyOf(rule, false),
        sequence: Math.max(0, ...sequences) + 1,
      }),
    );
  }

  public async updateRule(ruleId: MailRuleId, rule: MailRuleDraft): Promise<void> {
    await this.send(async (): Promise<void> =>
      this.graph.patch(`${rulesPath}/${encodeURIComponent(ruleId)}`, this.bodyOf(rule, true)),
    );
  }

  public async deleteRule(ruleId: MailRuleId): Promise<void> {
    await this.graph.delete(`${rulesPath}/${encodeURIComponent(ruleId)}`);
  }

  public async setRuleEnabled(ruleId: MailRuleId, isEnabled: boolean): Promise<void> {
    await this.graph.patch(`${rulesPath}/${encodeURIComponent(ruleId)}`, { isEnabled });
  }

  private async readRules(): Promise<ReadonlyArray<GraphMessageRuleDto>> {
    const page: GraphMessageRulePageDto = await this.graph.get(rulesPath, graphMessageRulePageSchema);
    return [...page.value].sort(
      (left: GraphMessageRuleDto, right: GraphMessageRuleDto): number => (left.sequence ?? 0) - (right.sequence ?? 0),
    );
  }

  // Graph answers a rule it won't keep (a folder that's gone, a bad address) with 400.
  private async send(request: () => Promise<void>): Promise<void> {
    try {
      await request();
    } catch (error: unknown) {
      if (error instanceof UnexpectedResponseError && error.status === 400) {
        throw new MailRuleInvalidError('Outlook refused the rule as written. Check its folder and addresses.', {
          cause: error,
        });
      }
      throw error;
    }
  }

  private toRule(dto: GraphMessageRuleDto, id: MailRuleId): MailRule {
    const other: Array<string> = [...dto.conditions.otherNames, ...dto.actions.otherNames];
    if (dto.conditions.subjectContains.length > 1) {
      other.push('several subject words');
    }
    if (!isEmpty(dto.exceptions)) {
      other.push('exceptions');
    }
    const folder: string | undefined = dto.actions.moveToFolder;
    return {
      id,
      name: cleanRuleText(dto.displayName ?? '') || 'Rule',
      isEnabled: dto.isEnabled !== false,
      conditions: {
        from: addressesOf(dto.conditions.fromAddresses),
        to: addressesOf(dto.conditions.sentToAddresses),
        subjectContains:
          dto.conditions.subjectContains.length === 1
            ? cleanRuleText(dto.conditions.subjectContains[0] ?? '')
            : undefined,
        hasAttachment: dto.conditions.hasAttachments,
      },
      actions: {
        moveToFolderId: folder !== undefined && isMailFolderId(folder) ? folder : undefined,
        markRead: dto.actions.markAsRead,
        flag: false,
        delete: dto.actions.delete,
        forwardTo: addressesOf(dto.actions.forwardTo),
        stopProcessing: dto.actions.stopProcessingRules,
      },
      isEditable: other.length === 0 && dto.isReadOnly !== true,
      summary: describeOtherParts(other),
    };
  }

  // An update names every condition and action Orbit edits, so one the user cleared is cleared.
  private bodyOf(rule: MailRuleDraft, isUpdate: boolean): Readonly<Record<string, unknown>> {
    const from: ReadonlyArray<GraphRecipientDto> = recipientsOf(rule.conditions.from, 'From');
    const to: ReadonlyArray<GraphRecipientDto> = recipientsOf(rule.conditions.to, 'To');
    const forward: ReadonlyArray<GraphRecipientDto> = recipientsOf(rule.actions.forwardTo, 'Forward to');
    const subject: string = rule.conditions.subjectContains?.trim() ?? '';
    const conditions: Record<string, unknown> = {};
    if (from.length > 0 || isUpdate) {
      conditions['fromAddresses'] = from;
    }
    if (to.length > 0 || isUpdate) {
      conditions['sentToAddresses'] = to;
    }
    if (subject !== '' || isUpdate) {
      conditions['subjectContains'] = subject === '' ? [] : [subject];
    }
    if (rule.conditions.hasAttachment || isUpdate) {
      conditions['hasAttachments'] = rule.conditions.hasAttachment;
    }
    const actions: Record<string, unknown> = { stopProcessingRules: rule.actions.stopProcessing };
    if (rule.actions.moveToFolderId !== undefined || isUpdate) {
      actions['moveToFolder'] = rule.actions.moveToFolderId ?? null;
    }
    if (rule.actions.markRead || isUpdate) {
      actions['markAsRead'] = rule.actions.markRead;
    }
    if (rule.actions.delete || isUpdate) {
      actions['delete'] = rule.actions.delete;
    }
    if (forward.length > 0 || isUpdate) {
      actions['forwardTo'] = forward;
    }
    return { displayName: rule.name.trim() || 'Rule', isEnabled: rule.isEnabled, conditions, actions };
  }

  private stateOf(status: string | null | undefined): AutoReplyState {
    switch (status) {
      case 'alwaysEnabled':
        return AutoReplyState.On;
      case 'scheduled':
        return AutoReplyState.Scheduled;
      default:
        return AutoReplyState.Off;
    }
  }

  private statusOf(state: AutoReplyState): string {
    switch (state) {
      case AutoReplyState.On:
        return 'alwaysEnabled';
      case AutoReplyState.Scheduled:
        return 'scheduled';
      case AutoReplyState.Off:
        return 'disabled';
    }
  }

  private audienceOf(audience: string | null | undefined): AutoReplyAudience {
    switch (audience) {
      case 'none':
        return AutoReplyAudience.Organisation;
      case 'contactsOnly':
        return AutoReplyAudience.Contacts;
      default:
        return AutoReplyAudience.Everyone;
    }
  }

  private externalAudienceOf(audience: AutoReplyAudience): string {
    switch (audience) {
      case AutoReplyAudience.Organisation:
        return 'none';
      case AutoReplyAudience.Contacts:
        return 'contactsOnly';
      case AutoReplyAudience.Everyone:
        return 'all';
    }
  }
}
