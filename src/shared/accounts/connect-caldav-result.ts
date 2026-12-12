import type { SignInResult } from './sign-in-result';

/**
 * How connecting a calendar account went. When the server sent Orbit on to another host, nothing
 * was sent there: the user is asked whether that host may have the password, and asking again with
 * it as the trusted origin carries on.
 */
export interface ConnectCalDavResult extends SignInResult {
  /** The origin (`https://host`) the server sent Orbit on to, for the user to confirm. */
  readonly redirectedTo?: string | undefined;
}
