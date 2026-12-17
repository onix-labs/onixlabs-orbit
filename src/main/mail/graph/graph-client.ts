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
import { graphMailScopes } from './graph-scopes';

const graphOrigin: string = 'https://graph.microsoft.com';
const graphBase: string = `${graphOrigin}/v1.0`;

/** A request body as it is sent: its text, and the type that says how to read it. */
interface GraphBody {
  readonly text: string;
  readonly contentType: string;
}

function jsonBody(body: unknown): GraphBody | undefined {
  return body === undefined ? undefined : { text: JSON.stringify(body), contentType: 'application/json' };
}

/**
 * Calls Microsoft Graph for one account. Paging links Graph returns are followed only when they
 * point back at Graph, so the account's token is never sent anywhere else.
 */
export class GraphClient {
  public constructor(
    private readonly http: HttpClient,
    private readonly tokens: AccessTokenSource,
    private readonly accountId: AccountId,
  ) {}

  public async get<TBody>(
    pathOrUrl: string,
    schema: ZodType<TBody>,
    headers: Readonly<Record<string, string>> = {},
  ): Promise<TBody> {
    const response: HttpResponse = await this.request(HttpMethod.Get, pathOrUrl, undefined, headers);
    return parseJsonBody(response, schema, 'Microsoft Graph response');
  }

  /**
   * A text answer, such as a message's MIME source.
   * @param path The path.
   * @returns Returns the text.
   */
  public async getText(path: string): Promise<string> {
    return (await this.request(HttpMethod.Get, path, undefined, { accept: 'text/plain' })).body;
  }

  /**
   * Bytes, such as a piece of an attachment's content.
   * @param path The path.
   * @param headers More headers, such as a `Range`.
   * @param signal Stops it.
   * @returns Returns the answer, its bytes in `bytes`.
   */
  public async getBytes(
    path: string,
    headers: Readonly<Record<string, string>>,
    signal: AbortSignal | undefined,
  ): Promise<HttpResponse> {
    return this.request(HttpMethod.Get, path, undefined, { accept: '*/*', ...headers }, true, signal);
  }

  public async post<TBody>(path: string, body: unknown, schema: ZodType<TBody>): Promise<TBody> {
    const response: HttpResponse = await this.request(HttpMethod.Post, path, jsonBody(body), {});
    return parseJsonBody(response, schema, 'Microsoft Graph response');
  }

  public async postWithoutAnswer(path: string, body: unknown): Promise<void> {
    await this.request(HttpMethod.Post, path, jsonBody(body), {});
  }

  /**
   * Sends a whole RFC 5322 message as it is, the way `sendMail` takes MIME: base64 text, sent as
   * `text/plain`.
   * @param path The path.
   * @param mime The message, with CRLF line endings.
   */
  public async postMime(path: string, mime: string): Promise<void> {
    await this.request(
      HttpMethod.Post,
      path,
      { text: Buffer.from(mime, 'utf8').toString('base64'), contentType: 'text/plain' },
      {},
    );
  }

  public async patch(path: string, body: unknown): Promise<void> {
    await this.request(HttpMethod.Patch, path, jsonBody(body), {});
  }

  public async delete(path: string): Promise<void> {
    await this.request(HttpMethod.Delete, path, undefined, {});
  }

  private async request(
    method: HttpMethod,
    pathOrUrl: string,
    body: GraphBody | undefined,
    headers: Readonly<Record<string, string>>,
    asBytes: boolean = false,
    signal?: AbortSignal,
  ): Promise<HttpResponse> {
    const url: string = this.resolve(pathOrUrl);
    const send: AuthorizedSend = async (token: string): Promise<HttpResponse> =>
      this.http.send({
        method,
        url,
        headers: {
          authorization: `Bearer ${token}`,
          accept: 'application/json',
          ...(body === undefined ? {} : { 'content-type': body.contentType }),
          ...headers,
        },
        body: body?.text,
        ...(asBytes ? { asBytes } : {}),
        ...(signal === undefined ? {} : { signal }),
      });
    const response: HttpResponse = await this.sendSignedIn(send);
    if (response.status === 429 || response.status === 503) {
      throw new MailThrottledError(readRetryAfter(response));
    }
    if (response.status === 404) {
      throw new MailNotFoundError('Microsoft Graph could not find it.');
    }
    // Graph answers a token without the scope (mailbox settings, say) with ErrorAccessDenied.
    if (response.status === 403 && /accessdenied/i.test(response.body)) {
      throw new MailboxPermissionMissingError('Microsoft Graph refused: the account lacks a permission.');
    }
    if (response.status >= 400) {
      throw new UnexpectedResponseError(`Microsoft Graph answered ${String(response.status)}.`, response.status);
    }
    return response;
  }

  // A 401 before the token expired means it was revoked (a password change, Orbit removed from the
  // account): refresh once and try again, and if the fresh token is refused too, the sign-in is gone.
  private async sendSignedIn(send: AuthorizedSend): Promise<HttpResponse> {
    const token: string = await this.tokens.getAccessToken(this.accountId, graphMailScopes);
    const response: HttpResponse = await send(token);
    if (response.status !== 401) {
      return response;
    }
    await this.tokens.reportAccessTokenRefused(this.accountId, token);
    const retried: HttpResponse = await send(await this.tokens.getAccessToken(this.accountId, graphMailScopes));
    if (retried.status === 401) {
      await this.tokens.reportSignInRefused(this.accountId);
      throw new AccountSignInRequiredError(this.accountId);
    }
    return retried;
  }

  private resolve(pathOrUrl: string): string {
    if (!pathOrUrl.startsWith('https://')) {
      return `${graphBase}${pathOrUrl}`;
    }
    if (new URL(pathOrUrl).origin !== graphOrigin) {
      throw new UnexpectedResponseError('Microsoft Graph sent a link to somewhere else.', 0);
    }
    return pathOrUrl;
  }
}
