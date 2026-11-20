import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type OnInit,
  signal,
  type WritableSignal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Badge } from '@pebble/components/badge/badge';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { Card } from '@pebble/components/card/card';
import { EmptyState } from '@pebble/components/empty-state/empty-state';
import type { SelectOption } from '@pebble/components/select/select-option';
import { Select } from '@pebble/components/select/select';
import { TextField } from '@pebble/components/text-field/text-field';
import { Intent } from '@pebble/core/intent';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import { ActivityDecision } from '@shared/ai/activity-decision';
import type { ActivityEntry } from '@shared/ai/activity-entry';
import { ExportFormat } from '@shared/ai/export-format';
import { debounceTime } from 'rxjs';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { AiShell } from '../../components/ai-shell/ai-shell';
import { decisionLabels } from '../../services/decision-labels';
import { partLabels } from '../../../../shared/parts/part-labels';
import type { ActivityFilterControls } from './activity-filter-controls';

const approved: ReadonlySet<ActivityDecision> = new Set<ActivityDecision>([
  ActivityDecision.AllowedByPolicy,
  ActivityDecision.ApprovedOnce,
  ActivityDecision.ApprovedForConversation,
]);

/**
 * Every action an agent ran or asked to run: who, what with what input (secrets hidden), what was
 * decided and what came of it. Filters, and export to JSON or CSV.
 */
@Component({
  selector: 'app-activity-page',
  imports: [AiShell, Badge, Button, Card, DatePipe, EmptyState, ReactiveFormsModule, Select, TextField],
  templateUrl: './activity-page.html',
  styleUrl: './activity-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActivityPage implements OnInit {
  protected readonly entries: WritableSignal<ReadonlyArray<ActivityEntry>> = signal<ReadonlyArray<ActivityEntry>>([]);
  protected readonly form: FormGroup<ActivityFilterControls>;
  protected readonly formats: typeof ExportFormat = ExportFormat;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly agentOptions: ReadonlyArray<SelectOption> = [
    { value: '', label: 'Every agent' },
    ...[...partLabels.entries()].map(([part, label]: [OrbitPartName, string]): SelectOption => ({
      value: part,
      label: `${label} agent`,
    })),
  ];
  protected readonly decisionOptions: ReadonlyArray<SelectOption> = [
    { value: '', label: 'Every decision' },
    ...[...decisionLabels.entries()].map(([decision, label]: [ActivityDecision, string]): SelectOption => ({
      value: decision,
      label,
    })),
  ];

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly toasts: PebbleToasts,
    formBuilder: NonNullableFormBuilder,
    destroyRef: DestroyRef,
  ) {
    this.form = formBuilder.group<ActivityFilterControls>({
      agent: formBuilder.control<string>(''),
      decision: formBuilder.control<string>(''),
      text: formBuilder.control<string>(''),
    });
    this.form.valueChanges.pipe(debounceTime(150), takeUntilDestroyed(destroyRef)).subscribe((): void => {
      void this.reload();
    });
  }

  public ngOnInit(): void {
    void this.reload();
  }

  protected agentLabel(entry: ActivityEntry): string {
    return partLabels.get(entry.agent) ?? entry.agent;
  }

  protected decisionLabel(entry: ActivityEntry): string {
    return decisionLabels.get(entry.decision) ?? entry.decision;
  }

  protected intentOf(entry: ActivityEntry): Intent {
    return approved.has(entry.decision) ? Intent.Success : Intent.Warning;
  }

  protected async export(format: ExportFormat): Promise<void> {
    if (await this.bridge.ai.exportActivity({ format })) {
      this.toasts.show('Activity log exported', Intent.Success);
    }
  }

  protected async reload(): Promise<void> {
    const filters: ActivityFilterControls = this.form.controls;
    this.entries.set(
      await this.bridge.ai.listActivity({
        agent: [...partLabels.keys()].find((part: string): boolean => part === filters.agent.value),
        decision: Object.values(ActivityDecision).find(
          (decision: string): boolean => decision === filters.decision.value,
        ),
        text: filters.text.value,
        limit: 500,
      }),
    );
  }
}
