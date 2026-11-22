import type { Account } from '@shared/accounts/account';
import type { AccountId } from '@shared/accounts/account-id';
import { ComposeMode } from '@shared/mail/compose-mode';
import { formatAddressList } from '@shared/mail/format-address-list';
import type { MailAddress } from '@shared/mail/mail-address';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailSignature } from '@shared/mail/mail-signature';
import { prefixSubject } from '@shared/mail/prefix-subject';

import type { ComposeDraft } from './compose-draft';
import { signatureBlock } from './signature-block';

function without(addresses: ReadonlyArray<MailAddress>, own: string): ReadonlyArray<MailAddress> {
  const seen: Set<string> = new Set<string>([own.toLowerCase()]);
  return addresses.filter((address: MailAddress): boolean => {
    const key: string = address.address.toLowerCase();
    if (seen.has(key) || key === '') {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function signatureFor(
  signatures: ReadonlyArray<MailSignature>,
  accountId: AccountId | undefined,
): MailSignature | undefined {
  return signatures.find((signature: MailSignature): boolean => signature.accountId === accountId);
}

/**
 * Starts a new message, a reply, a reply to everyone or a forward, filled in as a mail app would.
 * @param mode What to write.
 * @param message The message answered or forwarded.
 * @param account The account it came to (or the one to write from).
 * @param fallbackAccountId The account for a new message when none is given.
 * @param signatures Each account's signature: new messages end with it, and replies and forwards
 * when the user asked.
 * @returns Returns the draft.
 */
export function createComposeDraft(
  mode: ComposeMode,
  message: MailMessage | undefined,
  account: Account | undefined,
  fallbackAccountId: AccountId | undefined,
  signatures: ReadonlyArray<MailSignature> = [],
): ComposeDraft {
  if (mode === ComposeMode.New || message === undefined) {
    const accountId: AccountId | undefined = account?.id ?? fallbackAccountId;
    return {
      mode: ComposeMode.New,
      accountId,
      original: undefined,
      to: '',
      cc: '',
      bcc: '',
      subject: '',
      body: signatureBlock(signatureFor(signatures, accountId)),
    };
  }
  const signature: MailSignature | undefined = signatureFor(signatures, message.accountId);
  const own: string = account?.email ?? '';
  const replyTargets: ReadonlyArray<MailAddress> = message.replyTo.length > 0 ? message.replyTo : [message.from];
  const base: Omit<ComposeDraft, 'to' | 'cc' | 'subject'> = {
    mode,
    accountId: message.accountId,
    original: message.id,
    bcc: '',
    body: signature?.isOnReplies === true ? signatureBlock(signature) : '',
  };
  switch (mode) {
    case ComposeMode.Reply:
      return { ...base, to: formatAddressList(replyTargets), cc: '', subject: prefixSubject('Re', message.subject) };
    case ComposeMode.ReplyAll: {
      const to: ReadonlyArray<MailAddress> = without([...replyTargets, ...message.to], own);
      const cc: ReadonlyArray<MailAddress> = without(message.cc, own).filter(
        (address: MailAddress): boolean =>
          !to.some((other: MailAddress): boolean => other.address.toLowerCase() === address.address.toLowerCase()),
      );
      return {
        ...base,
        to: formatAddressList(to),
        cc: formatAddressList(cc),
        subject: prefixSubject('Re', message.subject),
      };
    }
    case ComposeMode.Forward:
      return { ...base, to: '', cc: '', subject: prefixSubject('Fwd', message.subject) };
  }
}
