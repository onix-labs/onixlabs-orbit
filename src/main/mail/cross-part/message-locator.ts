import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { MessageLookup } from '@shared/mail/message-lookup';
import type { MessageRef } from '@shared/mail/message-ref';
import type { ServerSearchResult } from '@shared/mail/server-search-result';

import type { MailCacheStore } from '../cache/mail-cache-store';
import type { MailService } from '../mail-service';

const searchLimit: number = 25;
const dayLength: number = 24 * 60 * 60 * 1000;

/**
 * Finds a message another part kept a link to (a to-do made from an email). Outlook and mail
 * servers give a message a new id when it moves to another folder, so when the id is no longer
 * known the message is looked for by its sender and the moment it arrived, which a move keeps:
 * first among the mail kept on this computer, then with the account's own search.
 */
export class MessageLocator {
  public constructor(
    private readonly cache: MailCacheStore,
    private readonly mail: MailService,
  ) {}

  public async locate(lookup: MessageLookup): Promise<MessageRef | undefined> {
    if ((await this.cache.getSummary(lookup.accountId, lookup.messageId)) !== undefined) {
      return { accountId: lookup.accountId, messageId: lookup.messageId };
    }
    const kept: MailMessageSummary | undefined = this.pick(
      await this.cache.findArrived(lookup.accountId, lookup.from, lookup.receivedAt),
      lookup,
    );
    if (kept !== undefined) {
      return { accountId: kept.accountId, messageId: kept.id };
    }
    // A day either side, as a service may file the day by its own zone.
    const arrived: number = Date.parse(lookup.receivedAt);
    const found: ServerSearchResult = await this.mail.searchServer({
      query: lookup.subject,
      accountId: lookup.accountId,
      limit: searchLimit,
      filters: {
        from: lookup.from,
        after: this.dayOf(arrived - dayLength),
        before: this.dayOf(arrived + 2 * dayLength),
      },
    });
    const hit: MailMessageSummary | undefined = this.pick(found.messages, lookup);
    return hit === undefined ? undefined : { accountId: hit.accountId, messageId: hit.id };
  }

  private dayOf(instant: number): string {
    return new Date(instant).toISOString().slice(0, 10);
  }

  private pick(candidates: ReadonlyArray<MailMessageSummary>, lookup: MessageLookup): MailMessageSummary | undefined {
    const arrived: number = Date.parse(lookup.receivedAt);
    const same: ReadonlyArray<MailMessageSummary> = candidates.filter(
      (candidate: MailMessageSummary): boolean =>
        candidate.accountId === lookup.accountId &&
        candidate.from.address.toLowerCase() === lookup.from.toLowerCase() &&
        Date.parse(candidate.receivedAt) === arrived,
    );
    return same.find((candidate: MailMessageSummary): boolean => candidate.subject === lookup.subject) ?? same[0];
  }
}
