import { htmlToText } from '@shared/mail/html-to-text';
import { isEmailAddress } from '@shared/mail/is-email-address';
import { isMailFolderId } from '@shared/mail/is-mail-folder-id';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import type { AutoReply } from '@shared/mail/mailbox-settings/auto-reply';
import { AutoReplyAudience } from '@shared/mail/mailbox-settings/auto-reply-audience';
import { AutoReplyState } from '@shared/mail/mailbox-settings/auto-reply-state';
import { isMailRuleId } from '@shared/mail/mailbox-settings/is-mail-rule-id';
import type { MailRule } from '@shared/mail/mailbox-settings/mail-rule';
import type { MailRuleDraft } from '@shared/mail/mailbox-settings/mail-rule-draft';
import type { MailRuleFeatures } from '@shared/mail/mailbox-settings/mail-rule-features';
import type { MailRuleId } from '@shared/mail/mailbox-settings/mail-rule-id';

import { gmailSettingsScope } from '../../accounts/oauth/gmail-settings-scope';
import { UnexpectedResponseError } from '../../net/unexpected-response-error';
import type { GmailFilterActionDto } from '../gmail/dto/gmail-filter-action-dto';
import type { GmailFilterCriteriaDto } from '../gmail/dto/gmail-filter-criteria-dto';
import type { GmailFilterDto } from '../gmail/dto/gmail-filter-dto';
import type { GmailFilterListDto } from '../gmail/dto/gmail-filter-list-dto';
import { gmailFilterListSchema } from '../gmail/dto/gmail-filter-list-schema';
import { gmailFilterSchema } from '../gmail/dto/gmail-filter-schema';
import type { GmailVacationDto } from '../gmail/dto/gmail-vacation-dto';
import { gmailVacationSchema } from '../gmail/dto/gmail-vacation-schema';
import type { GmailClient } from '../gmail/gmail-client';
import { cleanRuleText } from './clean-rule-text';
import { describeOtherParts } from './describe-other-parts';
import { MailRuleInvalidError } from './mail-rule-invalid-error';
import { MailboxSettingsProvider } from './mailbox-settings-provider';

const filtersPath: string = '/settings/filters';
/** Labels a filter adds or removes that stand for an action, not a place. */
const systemLabels: ReadonlySet<string> = new Set<string>([
  'INBOX',
  'TRASH',
  'SPAM',
  'STARRED',
  'UNREAD',
  'IMPORTANT',
  'SENT',
  'DRAFT',
  'CHAT',
]);

function isPlace(labelId: string): boolean {
  return !systemLabels.has(labelId) && !labelId.startsWith('CATEGORY_');
}

function instantOf(milliseconds: string | undefined): string | undefined {
  return milliseconds === undefined || Number(milliseconds) === 0
    ? undefined
    : new Date(Number(milliseconds)).toISOString();
}

function textOf(text: string | undefined): string | undefined {
  const cleaned: string = cleanRuleText(text ?? '');
  return cleaned === '' ? undefined : cleaned;
}

/**
 * Gmail's vacation responder and filters, through the Gmail API. Orbit's full Gmail scope reads
 * them; changing them needs `gmail.settings.basic`. Gmail can't change a filter, so an edit adds
 * the new one, then deletes the old.
 */
export class GmailMailboxSettingsProvider extends MailboxSettingsProvider {
  public readonly hasAutoReplySubject: boolean = true;
  public readonly hasExternalAutoReply: boolean = false;
  public readonly ruleFeatures: MailRuleFeatures = {
    hasNames: false,
    canDisable: false,
    canStopProcessing: false,
    canFlag: true,
    canLabel: true,
  };
  public readonly readScope: string | undefined = undefined;
  public readonly changeScope: string | undefined = gmailSettingsScope;

  public constructor(private readonly gmail: GmailClient) {
    super();
  }

  public async getAutoReply(): Promise<AutoReply> {
    const dto: GmailVacationDto = await this.gmail.get('/settings/vacation', gmailVacationSchema);
    const startsAt: string | undefined = instantOf(dto.startTime);
    const endsAt: string | undefined = instantOf(dto.endTime);
    const isScheduled: boolean = startsAt !== undefined || endsAt !== undefined;
    return {
      state:
        dto.enableAutoReply !== true ? AutoReplyState.Off : isScheduled ? AutoReplyState.Scheduled : AutoReplyState.On,
      startsAt,
      endsAt,
      message: (dto.responseBodyPlainText ?? htmlToText(dto.responseBodyHtml ?? '')).slice(0, 8000),
      subject: cleanRuleText(dto.responseSubject ?? '').slice(0, 250),
      audience:
        dto.restrictToDomain === true
          ? AutoReplyAudience.Organisation
          : dto.restrictToContacts === true
            ? AutoReplyAudience.Contacts
            : AutoReplyAudience.Everyone,
    };
  }

  public async saveAutoReply(autoReply: AutoReply): Promise<void> {
    const isScheduled: boolean = autoReply.state === AutoReplyState.Scheduled;
    const body: GmailVacationDto = {
      enableAutoReply: autoReply.state !== AutoReplyState.Off,
      responseSubject: autoReply.subject ?? '',
      responseBodyPlainText: autoReply.message,
      restrictToContacts: autoReply.audience === AutoReplyAudience.Contacts,
      restrictToDomain: autoReply.audience === AutoReplyAudience.Organisation,
      ...(isScheduled && autoReply.startsAt !== undefined ? { startTime: String(Date.parse(autoReply.startsAt)) } : {}),
      ...(isScheduled && autoReply.endsAt !== undefined ? { endTime: String(Date.parse(autoReply.endsAt)) } : {}),
    };
    try {
      await this.gmail.put('/settings/vacation', body, gmailVacationSchema);
    } catch (error: unknown) {
      if (error instanceof UnexpectedResponseError && error.status === 400) {
        throw new MailRuleInvalidError(
          autoReply.audience === AutoReplyAudience.Organisation
            ? 'Gmail refused the reply. Replying only to people in your organisation needs a Google Workspace account.'
            : 'Gmail refused the reply as written.',
          { cause: error },
        );
      }
      throw error;
    }
  }

  public async listRules(): Promise<ReadonlyArray<MailRule>> {
    const list: GmailFilterListDto = await this.gmail.get(filtersPath, gmailFilterListSchema);
    const rules: Array<MailRule> = [];
    for (const filter of list.filter ?? []) {
      if (filter.id !== undefined && isMailRuleId(filter.id)) {
        rules.push(this.toRule(filter, filter.id));
      }
    }
    return rules;
  }

  public async createRule(rule: MailRuleDraft): Promise<void> {
    try {
      await this.gmail.post(filtersPath, this.bodyOf(rule), gmailFilterSchema);
    } catch (error: unknown) {
      if (error instanceof UnexpectedResponseError && error.status === 400) {
        throw new MailRuleInvalidError(
          rule.actions.forwardTo === undefined
            ? 'Gmail refused the filter as written, or one just like it is already there.'
            : 'Gmail refused the filter. To forward, add and confirm the address under Forwarding in Gmail’s settings first.',
          { cause: error },
        );
      }
      throw error;
    }
  }

  public async updateRule(ruleId: MailRuleId, rule: MailRuleDraft): Promise<void> {
    await this.createRule(rule);
    await this.deleteRule(ruleId);
  }

  public async deleteRule(ruleId: MailRuleId): Promise<void> {
    await this.gmail.delete(`${filtersPath}/${encodeURIComponent(ruleId)}`);
  }

  public async setRuleEnabled(_ruleId: MailRuleId, _isEnabled: boolean): Promise<void> {
    await Promise.reject(new MailRuleInvalidError('Gmail filters are always on. Delete one to stop it.'));
  }

  private toRule(filter: GmailFilterDto, id: MailRuleId): MailRule {
    const criteria: GmailFilterCriteriaDto = filter.criteria ?? {};
    const action: GmailFilterActionDto = filter.action ?? {};
    const added: ReadonlyArray<string> = action.addLabelIds ?? [];
    const removed: ReadonlyArray<string> = action.removeLabelIds ?? [];
    const other: Array<string> = [];
    if (criteria.query !== undefined && criteria.query !== '') {
      other.push('words to search for');
    }
    if (criteria.negatedQuery !== undefined && criteria.negatedQuery !== '') {
      other.push('words to leave out');
    }
    if (criteria.size !== undefined) {
      other.push('size');
    }
    const places: ReadonlyArray<string> = added.filter(isPlace);
    const place: string | undefined = places[0];
    if (places.length > 1) {
      other.push('several labels');
    }
    const skipsInbox: boolean = removed.includes('INBOX');
    if (skipsInbox && place === undefined) {
      other.push('skip the inbox');
    }
    for (const label of added) {
      if (!isPlace(label) && label !== 'TRASH' && label !== 'STARRED') {
        other.push(label.startsWith('CATEGORY_') ? 'categorise' : `add ${label.toLowerCase()}`);
      }
    }
    for (const label of removed) {
      if (label !== 'INBOX' && label !== 'UNREAD') {
        other.push(label === 'SPAM' ? 'never send to spam' : `remove ${label.toLowerCase()}`);
      }
    }
    const placeId: MailFolderId | undefined = place !== undefined && isMailFolderId(place) ? place : undefined;
    return {
      id,
      name: '',
      isEnabled: true,
      conditions: {
        from: textOf(criteria.from),
        to: textOf(criteria.to),
        subjectContains: textOf(criteria.subject),
        hasAttachment: criteria.hasAttachment === true,
      },
      actions: {
        moveToFolderId: skipsInbox ? placeId : undefined,
        labelId: skipsInbox ? undefined : placeId,
        markRead: removed.includes('UNREAD'),
        flag: added.includes('STARRED'),
        delete: added.includes('TRASH'),
        forwardTo: textOf(action.forward),
        stopProcessing: false,
      },
      isEditable: other.length === 0,
      summary: describeOtherParts(other),
    };
  }

  private bodyOf(rule: MailRuleDraft): GmailFilterDto {
    const criteria: GmailFilterCriteriaDto = {
      ...(rule.conditions.from?.trim() ? { from: rule.conditions.from.trim() } : {}),
      ...(rule.conditions.to?.trim() ? { to: rule.conditions.to.trim() } : {}),
      ...(rule.conditions.subjectContains?.trim() ? { subject: rule.conditions.subjectContains.trim() } : {}),
      ...(rule.conditions.hasAttachment ? { hasAttachment: true } : {}),
    };
    const place: MailFolderId | undefined = rule.actions.moveToFolderId ?? rule.actions.labelId;
    const add: Array<string> = [];
    const remove: Array<string> = [];
    if (place !== undefined) {
      add.push(place);
    }
    if (rule.actions.moveToFolderId !== undefined) {
      remove.push('INBOX');
    }
    if (rule.actions.flag) {
      add.push('STARRED');
    }
    if (rule.actions.delete) {
      add.push('TRASH');
    }
    if (rule.actions.markRead) {
      remove.push('UNREAD');
    }
    const forward: string = rule.actions.forwardTo?.trim() ?? '';
    if (forward !== '' && !isEmailAddress(forward)) {
      throw new MailRuleInvalidError('A Gmail filter forwards to one address, such as sam@example.com.');
    }
    return {
      criteria,
      action: {
        ...(add.length === 0 ? {} : { addLabelIds: add }),
        ...(remove.length === 0 ? {} : { removeLabelIds: remove }),
        ...(forward === '' ? {} : { forward }),
      },
    };
  }
}
