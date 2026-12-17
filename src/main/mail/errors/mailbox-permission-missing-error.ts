import { UnexpectedResponseError } from '../../net/unexpected-response-error';

/**
 * The service refused a request because the account's token lacks the permission it needs (HTTP
 * 403 naming an access or scope problem): the account signed in before Orbit asked for it, or the
 * user unticked it on the consent page. It is still a 403 to everything that reads the status.
 */
export class MailboxPermissionMissingError extends UnexpectedResponseError {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, 403, options);
    this.name = 'MailboxPermissionMissingError';
  }
}
