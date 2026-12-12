import { AccountProvider } from '../accounts/account-provider';
import { maximumAttachmentBytes } from './maximum-attachment-bytes';

/** Gmail takes 25 MB of attachments in one message. */
const gmailLimit: number = 25 * 1024 * 1024;
/** iCloud Mail takes 20 MB in one message; most other mail servers take about as much. */
const iCloudLimit: number = 20 * 1024 * 1024;

/**
 * How many bytes of attachments one message may carry through an account's service, so the
 * compose window can warn before sending rather than the service refusing afterwards.
 * @param provider The account's service.
 * @returns Returns the limit in bytes.
 */
export function attachmentLimitFor(provider: AccountProvider): number {
  switch (provider) {
    case AccountProvider.Microsoft:
      return maximumAttachmentBytes;
    case AccountProvider.Google:
    case AccountProvider.Pretend:
      return gmailLimit;
    case AccountProvider.ICloud:
    case AccountProvider.Imap:
    case AccountProvider.CalDav:
      return iCloudLimit;
  }
}
