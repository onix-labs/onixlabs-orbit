import type { ActionEffect } from '../actions/action-effect';
import type { OrbitPartName } from '../actions/orbit-part-name';
import type { ActionPolicy } from './action-policy';

/**
 * One action and the user's rule for it. `isLocked` actions always ask and cannot be allowed.
 */
export interface ActionPolicyEntry {
  readonly name: string;
  readonly part: OrbitPartName;
  readonly title: string;
  readonly description: string;
  readonly effect: ActionEffect;
  readonly policy: ActionPolicy;
  readonly isDefault: boolean;
  readonly isLocked: boolean;
}
