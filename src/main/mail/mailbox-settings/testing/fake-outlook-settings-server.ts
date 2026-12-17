import { HttpClient } from '../../../net/http-client';
import { HttpMethod } from '../../../net/http-method';
import type { HttpRequest } from '../../../net/http-request';
import type { HttpResponse } from '../../../net/http-response';
import type { JsonRecord } from './json-record';
import { jsonResponse } from './json-response';
import { readJsonRecord } from './read-json-record';

const graph: string = 'https://graph.microsoft.com/v1.0';
const rulesUrl: string = `${graph}/me/mailFolders/inbox/messageRules`;

/**
 * Microsoft Graph's mailbox settings and inbox rules, for tests: it keeps the out-of-office reply
 * and the rules it is sent, and refuses everything with ErrorAccessDenied while the account
 * lacks `MailboxSettings.ReadWrite`.
 */
export class FakeOutlookSettingsServer extends HttpClient {
  public readonly sent: Array<HttpRequest> = [];
  public isGranted: boolean = true;
  public automaticReplies: JsonRecord = {
    status: 'disabled',
    externalAudience: 'all',
    internalReplyMessage: '',
    externalReplyMessage: '',
  };
  public rules: Array<JsonRecord> = [];
  private nextId: number = 1;

  public async send(request: HttpRequest): Promise<HttpResponse> {
    this.sent.push(request);
    await Promise.resolve();
    if (!this.isGranted) {
      return jsonResponse(403, { error: { code: 'ErrorAccessDenied', message: 'Access is denied.' } });
    }
    const url: string = request.url;
    if (url === `${graph}/me/mailboxSettings/automaticRepliesSetting` && request.method === HttpMethod.Get) {
      return jsonResponse(200, this.automaticReplies);
    }
    if (url === `${graph}/me/mailboxSettings` && request.method === HttpMethod.Patch) {
      const patch: JsonRecord = readJsonRecord(request.body);
      this.automaticReplies = {
        ...this.automaticReplies,
        ...readJsonRecord(JSON.stringify(patch['automaticRepliesSetting'])),
      };
      return jsonResponse(200, {});
    }
    if (url === rulesUrl && request.method === HttpMethod.Get) {
      return jsonResponse(200, { value: this.rules });
    }
    if (url === rulesUrl && request.method === HttpMethod.Post) {
      const rule: JsonRecord = { ...readJsonRecord(request.body), id: `rule-${String(this.nextId++)}` };
      this.rules.push(rule);
      return jsonResponse(201, rule);
    }
    return this.answerRule(request);
  }

  private answerRule(request: HttpRequest): HttpResponse {
    const id: string = decodeURIComponent(request.url.slice(rulesUrl.length + 1));
    const index: number = this.rules.findIndex((rule: JsonRecord): boolean => rule['id'] === id);
    if (!request.url.startsWith(`${rulesUrl}/`) || index < 0) {
      return jsonResponse(404, { error: { code: 'ErrorItemNotFound' } });
    }
    if (request.method === HttpMethod.Delete) {
      this.rules.splice(index, 1);
      return jsonResponse(204);
    }
    if (request.method === HttpMethod.Patch) {
      this.rules[index] = { ...this.rules[index], ...readJsonRecord(request.body) };
      return jsonResponse(200, this.rules[index]);
    }
    return jsonResponse(405);
  }
}
