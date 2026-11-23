/**
 * What a mailbox looks like now, to tell whether anything changed since the last look.
 */
export interface ImapFolderState {
  readonly uidValidity: string;
  readonly uidNext: number;
  readonly messages: number;
  readonly highestModseq: string | undefined;
}
