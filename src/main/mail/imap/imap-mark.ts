/** A flag or keyword to put on messages, or take off. */
export interface ImapMark {
  readonly flag: string;
  readonly isOn: boolean;
}
