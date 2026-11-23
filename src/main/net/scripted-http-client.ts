import { HttpClient } from './http-client';
import type { HttpRequest } from './http-request';
import type { HttpResponse } from './http-response';
import type { ScriptedReply } from './scripted-reply';

/**
 * A {@link HttpClient} for tests: answers each request with the first scripted reply whose method
 * and address match, and records every request it was sent.
 */
export class ScriptedHttpClient extends HttpClient {
  public readonly sent: Array<HttpRequest> = [];
  private readonly replies: Array<ScriptedReply> = [];

  /**
   * Adds a reply.
   * @param reply The reply. Unless `repeat` is set it is used once.
   * @returns Returns the client, to chain calls.
   */
  public reply(reply: ScriptedReply): this {
    this.replies.push(reply);
    return this;
  }

  public async send(request: HttpRequest): Promise<HttpResponse> {
    this.sent.push(request);
    const index: number = this.replies.findIndex(
      (reply: ScriptedReply): boolean =>
        reply.method === request.method &&
        (typeof reply.url === 'string' ? request.url === reply.url : reply.url.test(request.url)),
    );
    const reply: ScriptedReply | undefined = this.replies[index];
    if (reply === undefined) {
      throw new Error(`No scripted reply for ${request.method} ${request.url}`);
    }
    if (reply.repeat !== true) {
      this.replies.splice(index, 1);
    }
    const body: string = typeof reply.body === 'string' ? reply.body : JSON.stringify(reply.body ?? {});
    const bytes: Uint8Array | undefined = typeof reply.bytes === 'function' ? reply.bytes(request) : reply.bytes;
    return Promise.resolve({
      status: reply.status ?? 200,
      headers: new Map<string, string>(Object.entries(reply.headers ?? {})),
      body: bytes === undefined ? body : '',
      ...(bytes === undefined ? {} : { bytes }),
    });
  }

  /**
   * The requests sent to addresses matching a pattern.
   * @param pattern The pattern.
   * @returns Returns them, in order.
   */
  public sentTo(pattern: RegExp): ReadonlyArray<HttpRequest> {
    return this.sent.filter((request: HttpRequest): boolean => pattern.test(request.url));
  }
}
