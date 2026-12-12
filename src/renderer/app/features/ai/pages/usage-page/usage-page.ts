import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  type OnInit,
  type Signal,
  signal,
  untracked,
  type WritableSignal,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';
import { Notice } from '@pebble/components/notice/notice';
import { Intent } from '@pebble/core/intent';
import type { BackgroundBudgetStatus } from '@shared/ai/background-budget-status';
import { BudgetUnit } from '@shared/ai/budget-unit';
import { Card } from '@pebble/components/card/card';
import { EmptyState } from '@pebble/components/empty-state/empty-state';
import type { SegmentedOption } from '@pebble/components/segmented-control/segmented-option';
import { SegmentedControl } from '@pebble/components/segmented-control/segmented-control';
import { Stat } from '@pebble/components/stat/stat';
import type { ModelPriceInfo } from '@shared/ai/model-price-info';
import type { SetModelPriceRequest } from '@shared/ai/set-model-price-request';
import type { UsageRow } from '@shared/ai/usage-row';
import { findAiPreset } from '@shared/ai/find-ai-preset';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { AiShell } from '../../components/ai-shell/ai-shell';
import { ModelPrices } from '../../components/model-prices/model-prices';
import { AssistantState } from '../../services/assistant-state';
import { describeBackgroundSpend } from '../../services/describe-background-spend';
import { formatCost } from '../../services/format-cost';
import type { BudgetFormControls } from './budget-form-controls';
import { readLimit } from './read-limit';
import { partLabels } from '../../../../shared/parts/part-labels';

const units: ReadonlyMap<string, BudgetUnit> = new Map<string, BudgetUnit>(
  Object.values(BudgetUnit).map((unit: BudgetUnit): [string, BudgetUnit] => [unit, unit]),
);

/**
 * Tokens in and out per day, provider, model and agent, and what they cost: as the provider
 * reported it, or estimated from list prices and marked as an estimate. Also the background budget:
 * the most agents may spend by themselves each day and month, and what they have spent today. And
 * what each connected model costs, where the user can enter a price Orbit's list does not have.
 */
@Component({
  selector: 'app-usage-page',
  imports: [
    AiShell,
    Button,
    Card,
    DecimalPipe,
    EmptyState,
    ModelPrices,
    Notice,
    ReactiveFormsModule,
    SegmentedControl,
    Select,
    Stat,
    TextField,
  ],
  templateUrl: './usage-page.html',
  styleUrl: './usage-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsagePage implements OnInit {
  protected readonly days: WritableSignal<string> = signal<string>('7');
  protected readonly rows: WritableSignal<ReadonlyArray<UsageRow>> = signal<ReadonlyArray<UsageRow>>([]);
  protected readonly prices: WritableSignal<ReadonlyArray<ModelPriceInfo>> = signal<ReadonlyArray<ModelPriceInfo>>([]);
  protected readonly dayOptions: ReadonlyArray<SegmentedOption> = [
    { value: '7', label: '7 days' },
    { value: '30', label: '30 days' },
    { value: '90', label: '90 days' },
  ];
  protected readonly inputTokens: Signal<number> = computed<number>((): number =>
    this.rows().reduce((sum: number, row: UsageRow): number => sum + row.inputTokens, 0),
  );
  protected readonly outputTokens: Signal<number> = computed<number>((): number =>
    this.rows().reduce((sum: number, row: UsageRow): number => sum + row.outputTokens, 0),
  );
  protected readonly totalCost: Signal<string> = computed<string>((): string => {
    const known: ReadonlyArray<UsageRow> = this.rows().filter((row: UsageRow): boolean => row.cost !== undefined);
    const cost: number = known.reduce((sum: number, row: UsageRow): number => sum + (row.cost ?? 0), 0);
    return formatCost(
      known.length === 0 ? undefined : cost,
      known.some((row: UsageRow): boolean => row.costIsEstimate),
    );
  });

  protected readonly unitOptions: ReadonlyArray<SelectOption> = [
    { value: BudgetUnit.Dollars, label: 'US dollars' },
    { value: BudgetUnit.Tokens, label: 'Tokens' },
  ];
  protected readonly number: TextFieldType = TextFieldType.Number;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly budgetForm: FormGroup<BudgetFormControls>;
  protected readonly budgetError: WritableSignal<string> = signal<string>('');
  protected readonly budgetSaved: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly backgroundSpend: Signal<string> = computed<string>((): string => {
    const status: BackgroundBudgetStatus | undefined = this.state.budget();
    return status === undefined ? '' : describeBackgroundSpend(status);
  });
  protected readonly isBackgroundPaused: Signal<boolean> = computed<boolean>(
    (): boolean => this.state.budget()?.isPaused ?? false,
  );

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly state: AssistantState,
    formBuilder: NonNullableFormBuilder,
  ) {
    this.budgetForm = formBuilder.group<BudgetFormControls>({
      unit: formBuilder.control<string>(BudgetUnit.Dollars),
      daily: formBuilder.control<string>(''),
      monthly: formBuilder.control<string>(''),
    });
    // The form lives outside the signal graph, so the saved budget is copied in once it arrives.
    let isFilled: boolean = false;
    effect((): void => {
      const status: BackgroundBudgetStatus | undefined = state.budget();
      if (status === undefined || isFilled) {
        return;
      }
      isFilled = true;
      untracked((): void => {
        this.budgetForm.setValue({
          unit: status.budget.unit,
          daily: status.budget.daily === undefined ? '' : String(status.budget.daily),
          monthly: status.budget.monthly === undefined ? '' : String(status.budget.monthly),
        });
      });
    });
  }

  public ngOnInit(): void {
    void this.reload();
    void this.reloadPrices();
    void this.state.start();
  }

  protected async saveBudget(): Promise<void> {
    const daily: number | undefined = readLimit(this.budgetForm.controls.daily.value);
    const monthly: number | undefined = readLimit(this.budgetForm.controls.monthly.value);
    this.budgetSaved.set(false);
    if (Number.isNaN(daily) || Number.isNaN(monthly)) {
      this.budgetError.set('Each limit is a number above zero, or empty for no limit.');
      return;
    }
    this.budgetError.set('');
    await this.state.setBudget({
      unit: units.get(this.budgetForm.controls.unit.value) ?? BudgetUnit.Dollars,
      daily,
      monthly,
    });
    this.budgetSaved.set(true);
  }

  protected async setPrice(request: SetModelPriceRequest): Promise<void> {
    this.prices.set(await this.bridge.ai.setModelPrice(request));
  }

  protected async choose(value: string): Promise<void> {
    this.days.set(value);
    await this.reload();
  }

  protected provider(row: UsageRow): string {
    return findAiPreset(row.provider).label;
  }

  protected agent(row: UsageRow): string {
    return partLabels.get(row.agent) ?? row.agent;
  }

  protected cost(row: UsageRow): string {
    return formatCost(row.cost, row.costIsEstimate);
  }

  private async reloadPrices(): Promise<void> {
    this.prices.set(await this.bridge.ai.listModelPrices());
  }

  private async reload(): Promise<void> {
    this.rows.set(await this.bridge.ai.getUsage({ days: Number(this.days()) }));
  }
}
