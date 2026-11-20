/**
 * A web API's answer. Header names are lower case.
 */
export interface HttpResponse {
  readonly status: number;
  readonly headers: ReadonlyMap<string, string>;
  readonly body: string;
}
