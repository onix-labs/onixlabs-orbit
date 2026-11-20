/**
 * What answering an invitation from mail did.
 */
export interface InvitationAnswer {
  readonly title: string;
  /**
   * Who Orbit emailed the reply to, when the invitation was kept only in Orbit; `undefined` when
   * the account's own calendar tells the organiser (Outlook, iCloud) or there was nobody to tell.
   */
  readonly repliedTo: string | undefined;
}
