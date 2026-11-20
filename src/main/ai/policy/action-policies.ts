import type { ActionSummary } from '@shared/actions/action-summary';
import { alwaysNeedsApproval } from '@shared/actions/always-needs-approval';
import { ActionPolicy } from '@shared/ai/action-policy';
import type { ActionPolicyEntry } from '@shared/ai/action-policy-entry';

import type { ActionRegistry } from '../../actions/action-registry';
import { effectiveActionPolicy } from './effective-action-policy';
import type { ActionPolicyStore } from './action-policy-store';
import { PolicyLockedError } from './policy-locked-error';

/**
 * The user's per-action rules, kept in memory once loaded so the approval gate never waits on the
 * disk.
 */
export class ActionPolicies {
  private stored: Map<string, ActionPolicy> = new Map<string, ActionPolicy>();

  public constructor(
    private readonly store: ActionPolicyStore,
    private readonly registry: ActionRegistry,
  ) {}

  public async load(): Promise<void> {
    this.stored = new Map<string, ActionPolicy>(await this.store.load());
  }

  public effective(action: ActionSummary): ActionPolicy {
    return effectiveActionPolicy(action.effect, this.stored.get(action.name));
  }

  public list(): ReadonlyArray<ActionPolicyEntry> {
    return this.registry.list().map((action: ActionSummary): ActionPolicyEntry => ({
      name: action.name,
      part: action.part,
      title: action.title,
      description: action.description,
      effect: action.effect,
      policy: this.effective(action),
      isDefault: !this.stored.has(action.name),
      isLocked: alwaysNeedsApproval(action.effect),
    }));
  }

  public async set(name: string, policy: ActionPolicy | undefined): Promise<ReadonlyArray<ActionPolicyEntry>> {
    const action: ActionSummary | undefined = this.registry.get(name)?.summary;
    if (action === undefined) {
      throw new Error(`${name} is not an action.`);
    }
    if (policy === ActionPolicy.Allow && alwaysNeedsApproval(action.effect)) {
      throw new PolicyLockedError(name);
    }
    await this.store.save(name, policy);
    if (policy === undefined) {
      this.stored.delete(name);
    } else {
      this.stored.set(name, policy);
    }
    return this.list();
  }
}
