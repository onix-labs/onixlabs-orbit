import { HttpClient } from '../http/http-client';
import type { HttpRequest } from '../http/http-request';
import type { HttpResponse } from '../http/http-response';

/**
 * An {@link HttpClient} that answers from a function the test writes, and remembers every request.
 */
export class ScriptedHttpClient extends HttpClient {
  public readonly requests: Array<HttpRequest> = [];

  public constructor(private readonly answer: (request: HttpRequest) => HttpResponse) {
    super();
  }

  public async send(request: HttpRequest): Promise<HttpResponse> {
    this.requests.push(request);
    return Promise.resolve(this.answer(request));
  }
}
