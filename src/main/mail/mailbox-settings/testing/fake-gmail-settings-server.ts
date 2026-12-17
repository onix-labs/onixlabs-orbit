import { HttpClient } from '../../../net/http-client';
import { HttpMethod } from '../../../net/http-method';
import type { HttpRequest } from '../../../net/http-request';
import type { HttpResponse } from '../../../net/http-response';
import type { JsonRecord } from './json-record';
import { jsonResponse } from './json-response';
import { readJsonRecord } from './read-json-record';

const settings: string = 'https://gmail.googleapis.com/gmail/v1/users/me/settings';

/**
 * Gmail's vacation responder and filters, for tests. Like Gmail, it lets the full mail scope read
 * them but refuses changes with ACCESS_TOKEN_SCOPE_INSUFFICIENT until the account grants
 * `gmail.settings.basic`, and refuses to forward to an address not confirmed for forwarding.
 */
export class FakeGmailSettingsServer extends HttpClient {
  public readonly sent: Array<HttpRequest> = [];
  public canChange: boolean = true;
  public readonly forwardingAddresses: Set<string> = new Set<string>();
  public vacation: JsonRecord = { enableAutoReply: false };
  public filters: Array<JsonRecord> = [];
  private nextId: number = 1;

  public async send(request: HttpRequest): Promise<HttpResponse> {
    this.sent.push(request);
    await Promise.resolve();
    if (request.method !== HttpMethod.Get && !this.canChange) {
      return jsonResponse(403, {
        error: { code: 403, status: 'PERMISSION_DENIED', details: [{ reason: 'ACCESS_TOKEN_SCOPE_INSUFFICIENT' }] },
      });
    }
    if (request.url === `${settings}/vacation`) {
      if (request.method === HttpMethod.Put) {
        this.vacation = readJsonRecord(request.body);
      }
      return jsonResponse(200, this.vacation);
    }
    if (request.url === `${settings}/filters` && request.method === HttpMethod.Get) {
      return jsonResponse(200, this.filters.length === 0 ? {} : { filter: this.filters });
    }
    if (request.url === `${settings}/filters` && request.method === HttpMethod.Post) {
      return this.create(readJsonRecord(request.body));
    }
    const id: string = decodeURIComponent(request.url.slice(`${settings}/filters/`.length));
    const index: number = this.filters.findIndex((filter: JsonRecord): boolean => filter['id'] === id);
    if (request.method === HttpMethod.Delete && index >= 0) {
      this.filters.splice(index, 1);
      return jsonResponse(204);
    }
    return jsonResponse(404, { error: { code: 404 } });
  }

  private create(filter: JsonRecord): HttpResponse {
    const action: JsonRecord = readJsonRecord(JSON.stringify(filter['action'] ?? {}));
    const forward: unknown = action['forward'];
    if (typeof forward === 'string' && !this.forwardingAddresses.has(forward)) {
      return jsonResponse(400, { error: { code: 400, message: 'Unrecognized forwarding address' } });
    }
    const kept: JsonRecord = { ...filter, id: `filter-${String(this.nextId++)}` };
    this.filters.push(kept);
    return jsonResponse(200, kept);
  }
}
