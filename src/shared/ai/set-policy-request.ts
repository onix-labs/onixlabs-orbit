import type { ActionPolicy } from './action-policy';

/**
 * Sets the user's rule for one action. `undefined` goes back to the default.
 */
export interface SetPolicyRequest {
  readonly name: string;
  readonly policy: ActionPolicy | undefined;
}
