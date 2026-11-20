import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { PageMessageContract } from '../page-message-contract';
import { PageChannel } from '../page-channel';

/**
 * Sent by a page's passkey guard when it declined a passkey request. It carries nothing: the main
 * process takes the site from the sending frame, not from anything the page says.
 */
export const pagePasskeyDeclinedContract: PageMessageContract<EmptyRequest> = {
  channel: PageChannel.PasskeyDeclined,
  payload: emptyRequestSchema,
};
