import type { HttpRequest } from './http-request';
import type { HttpResponse } from './http-response';

/**
 * Sends requests to calendar servers. Redirects are not followed, so the caller decides whether a
 * redirect may carry the account's credentials. Tests use a scripted fake.
 */
export abstract class HttpClient {
  /**
   * @param request The request.
   * @returns Returns the response, whatever its status.
   * @throws CalendarNetworkError when the server cannot be reached.
   */
  public abstract send(request: HttpRequest): Promise<HttpResponse>;
}
