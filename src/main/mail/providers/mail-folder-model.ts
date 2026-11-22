/**
 * How a provider files messages: each in one folder (Outlook, the pretend inbox), or under any
 * number of labels (Gmail), where archiving only takes the inbox's label off.
 */
export enum MailFolderModel {
  OneFolder = 'one-folder',
  Labels = 'labels',
}
