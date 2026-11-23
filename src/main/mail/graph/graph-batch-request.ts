import type { HttpMethod } from '../../net/http-method';

/**
 * One request inside a Graph JSON `$batch`, by its path below `/v1.0`.
 */
export interface GraphBatchRequest {
  readonly method: HttpMethod;
  readonly url: string;
  readonly body?: unknown;
}
