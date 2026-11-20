/**
 * A Gmail label, which Orbit shows as a folder.
 */
export interface GmailLabelDto {
  readonly id: string;
  readonly name: string;
  readonly type?: string | undefined;
  readonly messagesTotal?: number | undefined;
  readonly messagesUnread?: number | undefined;
}
