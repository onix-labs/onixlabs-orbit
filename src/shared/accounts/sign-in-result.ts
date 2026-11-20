import type { ConnectedAccount } from './connected-account';
import type { SignInOutcome } from './sign-in-outcome';

/**
 * What an attempt to sign in to an account produced.
 */
export interface SignInResult {
  readonly outcome: SignInOutcome;
  readonly account: ConnectedAccount | undefined;
  /** One line a person can read. Never carries a token. */
  readonly message: string;
}
