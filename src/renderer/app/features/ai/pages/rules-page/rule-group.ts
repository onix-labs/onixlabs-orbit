import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { ActionPolicyEntry } from '@shared/ai/action-policy-entry';

/**
 * One part's actions on the rules page.
 */
export interface RuleGroup {
  readonly part: OrbitPartName;
  readonly label: string;
  readonly entries: ReadonlyArray<ActionPolicyEntry>;
}
