import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import type { MailRuleDraft } from '@shared/mail/mailbox-settings/mail-rule-draft';

function folderName(folders: ReadonlyArray<MailFolder>, id: MailFolderId): string {
  return folders.find((folder: MailFolder): boolean => folder.id === id)?.name ?? 'a folder';
}

/**
 * A rule in a line: what it matches, then what it does.
 * @param rule The rule.
 * @param folders The account's folders, to name the one it moves to.
 * @returns Returns the line, such as `From sam@example.com → move to Receipts, mark read`.
 */
export function describeMailRule(rule: MailRuleDraft, folders: ReadonlyArray<MailFolder>): string {
  const { conditions, actions } = rule;
  const matches: Array<string> = [];
  if (conditions.from !== undefined && conditions.from !== '') {
    matches.push(`From ${conditions.from}`);
  }
  if (conditions.to !== undefined && conditions.to !== '') {
    matches.push(`To ${conditions.to}`);
  }
  if (conditions.subjectContains !== undefined && conditions.subjectContains !== '') {
    matches.push(`Subject has “${conditions.subjectContains}”`);
  }
  if (conditions.hasAttachment) {
    matches.push('Has an attachment');
  }
  const does: Array<string> = [];
  if (actions.moveToFolderId !== undefined) {
    does.push(`move to ${folderName(folders, actions.moveToFolderId)}`);
  }
  if (actions.labelId !== undefined) {
    does.push(`label ${folderName(folders, actions.labelId)}`);
  }
  if (actions.markRead) {
    does.push('mark read');
  }
  if (actions.flag) {
    does.push('star');
  }
  if (actions.delete) {
    does.push('delete');
  }
  if (actions.forwardTo !== undefined && actions.forwardTo !== '') {
    does.push(`forward to ${actions.forwardTo}`);
  }
  const left: string = matches.length === 0 ? 'Any message' : matches.join(' · ');
  return does.length === 0 ? left : `${left} → ${does.join(', ')}`;
}
