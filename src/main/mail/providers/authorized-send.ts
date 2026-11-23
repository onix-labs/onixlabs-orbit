import type { HttpResponse } from '../../net/http-response';

/**
 * Sends one request to a mail service with the access token given, so it can be sent again with a
 * fresh token when the first is refused.
 */
export type AuthorizedSend = (accessToken: string) => Promise<HttpResponse>;
