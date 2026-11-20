import type { HttpMethod } from './http-method';

/**
 * One answer a {@link ScriptedHttpClient} gives.
 */
export interface ScriptedReply {
  readonly method: HttpMethod;
  readonly url: string | RegExp;
  readonly status?: number | undefined;
  /** Response headers, with lower-case names. */
  readonly headers?: Readonly<Record<string, string>> | undefined;
  /** A string is sent as it is; anything else as JSON. */
  readonly body?: unknown;
  /** Answer every matching request, not just the first. */
  readonly repeat?: boolean | undefined;
}
