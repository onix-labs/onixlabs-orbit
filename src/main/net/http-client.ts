import type { HttpRequest } from './http-request';
import type { HttpResponse } from './http-response';

/**
 * Sends requests to web APIs. Behind an abstraction so sign-in and the mail providers are tested
 * with scripted answers, never the network.
 */
export abstract class HttpClient {
  /**
   * @param request The request.
   * @returns Returns the response, whatever its status.
   * @throws Error when the request could not be sent or timed out.
   */
  public abstract send(request: HttpRequest): Promise<HttpResponse>;
}
