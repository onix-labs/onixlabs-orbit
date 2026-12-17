import type { AccountId } from '@shared/accounts/account-id';
import type { ZodType } from 'zod';

import type { AccessTokenSource } from '../../accounts/access-token-source';
import { AccountSignInRequiredError } from '../../accounts/account-sign-in-required-error';
import type { HttpClient } from '../../net/http-client';
import { HttpMethod } from '../../net/http-method';
import type { HttpResponse } from '../../net/http-response';
import { parseJsonBody } from '../../net/parse-json-body';
import { UnexpectedResponseError } from '../../net/unexpected-response-error';
import { MailNotFoundError } from '../errors/mail-not-found-error';
import { MailboxPermissionMissingError } from '../errors/mailbox-permission-missing-error';
import { MailThrottledError } from '../errors/mail-throttled-error';
import { readRetryAfter } from '../errors/read-retry-after';
import type { AuthorizedSend } from '../providers/authorized-send';
import { gmailScopes } from './gmail-scopes';

const gmailBase: string = 'https://gmail.googleapis.com/gmail/v1/users/me';
/** Where messages too large for a JSON body go, with their metadata (RFC 2387 multipart). */
const gmailUploadBase: string = 'https://gmail.googleapis.com/upload/gmail/v1/users/me';

/**
 * Calls the Gmail API for one account.
 */
export class GmailClient {
  public constructor(
    private readonly http: HttpClient,
    private readonly tokens: AccessTokenSource,
    private readonly accountId: AccountId,
  ) {}

  public async get<TBody>(path: string, schema: ZodType<TBody>): Promise<TBody> {
    return parseJsonBody(await this.request(HttpMethod.Get, path, undefined), schema, 'Gmail response');
  }

  public async post<TBody>(path: string, body: unknown, schema: ZodType<TBody>): Promise<TBody> {
    return parseJsonBody(await this.request(HttpMethod.Post, path, body), schema, 'Gmail response');
  }

  public async put<TBody>(path: string, body: unknown, schema: ZodType<TBody>): Promise<TBody> {
    return parseJsonBody(await this.request(HttpMethod.Put, path, body), schema, 'Gmail response');
  }

  public async patch<TBody>(path: string, body: unknown, schema: ZodType<TBody>): Promise<TBody> {
    return parseJsonBody(await this.request(HttpMethod.Patch, path, body), schema, 'Gmail response');
  }

  public async postWithoutAnswer(path: string, body: unknown): Promise<void> {
    await this.request(HttpMethod.Post, path, body);
  }

  public async delete(path: string): Promise<void> {
    await this.request(HttpMethod.Delete, path, undefined);
  }

  /**
   * Sends a whole RFC 5322 message through Gmail's upload endpoint, which takes up to 35 MB where
   * a JSON body takes far less.
   * @param path The method, such as `/messages/send` or `/drafts`.
   * @param metadata Its JSON part (a thread id, or a draft's wrapper).
   * @param message The message, base64 inside, so plain ASCII.
   * @param boundary The multipart boundary.
   * @param schema The answer's shape.
   * @param method POST to create, PUT to replace (a draft).
   * @returns Returns the answer.
   */
  public async upload<TBody>(
    path: string,
    metadata: unknown,
    message: string,
    boundary: string,
    schema: ZodType<TBody>,
    method: HttpMethod = HttpMethod.Post,
  ): Promise<TBody> {
    const body: string = [
      `--${boundary}`,
      'Content-Type: application/json; charset=UTF-8',
      '',
      JSON.stringify(metadata),
      `--${boundary}`,
      'Content-Type: message/rfc822',
      '',
      message,
      `--${boundary}--`,
      '',
    ].join('\r\n');
    const response: HttpResponse = this.check(
      await this.sendSignedIn(async (token: string): Promise<HttpResponse> =>
        this.http.send({
          method,
          url: `${gmailUploadBase}${path}?uploadType=multipart`,
          headers: {
            authorization: `Bearer ${token}`,
            accept: 'application/json',
            'content-type': `multipart/related; boundary=${boundary}`,
          },
          body,
        }),
      ),
    );
    return parseJsonBody(response, schema, 'Gmail response');
  }

  private async request(method: HttpMethod, path: string, body: unknown): Promise<HttpResponse> {
    const send: AuthorizedSend = async (token: string): Promise<HttpResponse> =>
      this.http.send({
        method,
        url: `${gmailBase}${path}`,
        headers: {
          authorization: `Bearer ${token}`,
          accept: 'application/json',
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    return this.check(await this.sendSignedIn(send));
  }

  private check(response: HttpResponse): HttpResponse {
    // Gmail throttles with 429, or 403 with the reason rateLimitExceeded or userRateLimitExceeded.
    if (response.status === 429 || (response.status === 403 && /ratelimitexceeded/i.test(response.body))) {
      throw new MailThrottledError(readRetryAfter(response));
    }
    if (response.status === 404) {
      throw new MailNotFoundError('Gmail could not find it.');
    }
    // A token without the scope (Gmail's settings, say): ACCESS_TOKEN_SCOPE_INSUFFICIENT, or the
    // reason insufficientPermissions.
    if (response.status === 403 && /insufficient/i.test(response.body)) {
      throw new MailboxPermissionMissingError('Gmail refused: the account lacks a permission.');
    }
    if (response.status >= 400) {
      throw new UnexpectedResponseError(`Gmail answered ${String(response.status)}.`, response.status);
    }
    return response;
  }

  // A 401 before the token expired means it was revoked (a password change, Orbit removed from the
  // account): refresh once and try again, and if the fresh token is refused too, the sign-in is gone.
  private async sendSignedIn(send: AuthorizedSend): Promise<HttpResponse> {
    const token: string = await this.tokens.getAccessToken(this.accountId, gmailScopes);
    const response: HttpResponse = await send(token);
    if (response.status !== 401) {
      return response;
    }
    await this.tokens.reportAccessTokenRefused(this.accountId, token);
    const retried: HttpResponse = await send(await this.tokens.getAccessToken(this.accountId, gmailScopes));
    if (retried.status === 401) {
      await this.tokens.reportSignInRefused(this.accountId);
      throw new AccountSignInRequiredError(this.accountId);
    }
    return retried;
  }
}
