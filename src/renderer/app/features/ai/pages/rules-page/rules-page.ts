import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type OnInit,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Badge } from '@pebble/components/badge/badge';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Card } from '@pebble/components/card/card';
import { Notice } from '@pebble/components/notice/notice';
import type { SelectOption } from '@pebble/components/select/select-option';
import { Select } from '@pebble/components/select/select';
import { Intent } from '@pebble/core/intent';
import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import { ActionPolicy } from '@shared/ai/action-policy';
import type { ActionPolicyEntry } from '@shared/ai/action-policy-entry';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { AiShell } from '../../components/ai-shell/ai-shell';
import { effectLabels } from '../../services/effect-labels';
import { partLabels } from '../../../../shared/parts/part-labels';
import type { RuleGroup } from './rule-group';

/**
 * The user's rule for each action: run without asking, ask, or never. Anything that sends,
 * deletes, books, pays or shares always asks, so "run without asking" is not offered for it.
 */
@Component({
  selector: 'app-rules-page',
  imports: [AiShell, Badge, Button, Card, Notice, Select],
  templateUrl: './rules-page.html',
  styleUrl: './rules-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RulesPage implements OnInit {
  protected readonly entries: WritableSignal<ReadonlyArray<ActionPolicyEntry>> = signal<
    ReadonlyArray<ActionPolicyEntry>
  >([]);
  protected readonly failure: WritableSignal<string> = signal<string>('');
  protected readonly groups: Signal<ReadonlyArray<RuleGroup>> = computed<ReadonlyArray<RuleGroup>>(
    (): ReadonlyArray<RuleGroup> =>
      [...partLabels.entries()]
        .map(([part, label]: [OrbitPartName, string]): RuleGroup => ({
          part,
          label,
          entries: this.entries().filter((entry: ActionPolicyEntry): boolean => entry.part === part),
        }))
        .filter((group: RuleGroup): boolean => group.entries.length > 0),
  );
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly danger: Intent = Intent.Danger;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly neutral: Intent = Intent.Neutral;

  public constructor(private readonly bridge: OrbitBridge) {}

  public ngOnInit(): void {
    void this.reload();
  }

  protected effectLabel(entry: ActionPolicyEntry): string {
    return effectLabels.get(entry.effect) ?? entry.effect;
  }

  protected options(entry: ActionPolicyEntry): ReadonlyArray<SelectOption> {
    return [
      { value: ActionPolicy.Allow, label: 'Run without asking', disabled: entry.isLocked },
      { value: ActionPolicy.Ask, label: 'Ask me' },
      { value: ActionPolicy.Deny, label: 'Never' },
    ];
  }

  protected async choose(entry: ActionPolicyEntry, value: string): Promise<void> {
    const policy: ActionPolicy | undefined = Object.values(ActionPolicy).find(
      (each: string): boolean => each === value,
    );
    await this.set(entry, policy);
  }

  protected async reset(entry: ActionPolicyEntry): Promise<void> {
    await this.set(entry, undefined);
  }

  private async set(entry: ActionPolicyEntry, policy: ActionPolicy | undefined): Promise<void> {
    this.failure.set('');
    try {
      this.entries.set(await this.bridge.ai.setPolicy({ name: entry.name, policy }));
    } catch {
      this.failure.set(`${entry.title} could not be changed.`);
      await this.reload();
    }
  }

  private async reload(): Promise<void> {
    this.entries.set(await this.bridge.ai.listPolicies());
  }
}
