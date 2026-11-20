/**
 * What testing a connection found: whether it answered, what to tell the user, and the models it
 * offers.
 */
export interface ConnectionTestResult {
  readonly ok: boolean;
  readonly message: string;
  readonly models: ReadonlyArray<string>;
}
