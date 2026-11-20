/**
 * What the browser's User-Agent is built from.
 */
export interface UserAgentParts {
  readonly chromiumVersion: string;
  readonly platform: string;
  readonly brandName: string;
  readonly brandVersion: string;
}
