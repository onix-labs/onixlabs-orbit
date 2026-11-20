import type { AccountId } from '@shared/accounts/account-id';
import type { ZodType } from 'zod';

import type { AccessTokenSource } from '../../accounts/access-token-source';
import type { HttpClient } from '../../net/http-client';
import { HttpMethod } from '../../net/http-method';
import type { HttpResponse } from '../../net/http-response';
import { parseJsonBody } from '../../net/parse-json-body';
import { UnexpectedResponseError } from '../../net/unexpected-response-error';
import { MailNotFoundError } from '../errors/mail-not-found-error';
import { MailThrottledError } from '../errors/mail-throttled-error';
import { readRetryAfter } from '../errors/read-retry-after';
import { gmailScopes } from './gmail-scopes';

const gmailBase: string = 'https://gmail.googleapis.com/gmail/v1/users/me';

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

  public async postWithoutAnswer(path: string, body: unknown): Promise<void> {
    await this.request(HttpMethod.Post, path, body);
  }

  public async delete(path: string): Promise<void> {
    await this.request(HttpMethod.Delete, path, undefined);
  }

  private async request(method: HttpMethod, path: string, body: unknown): Promise<HttpResponse> {
    const token: string = await this.tokens.getAccessToken(this.accountId, gmailScopes);
    const response: HttpResponse = await this.http.send({
      method,
      url: `${gmailBase}${path}`,
      headers: {
        authorization: `Bearer ${token}`,
        accept: 'application/json',
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    // Gmail throttles with 429, or 403 with the reason rateLimitExceeded or userRateLimitExceeded.
    if (response.status === 429 || (response.status === 403 && /ratelimitexceeded/i.test(response.body))) {
      throw new MailThrottledError(readRetryAfter(response));
    }
    if (response.status === 404) {
      throw new MailNotFoundError('Gmail could not find it.');
    }
    if (response.status >= 400) {
      throw new UnexpectedResponseError(`Gmail answered ${String(response.status)}.`, response.status);
    }
    return response;
  }
}
