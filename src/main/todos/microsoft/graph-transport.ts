import type { GraphRequest } from './graph-request';
import type { GraphResponse } from './graph-response';

/**
 * Sends requests to Microsoft Graph, behind an abstraction so the provider is tested with a fake.
 */
export abstract class GraphTransport {
  public abstract send(request: GraphRequest): Promise<GraphResponse>;
}
