import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type OnInit,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Card } from '@pebble/components/card/card';
import { EmptyState } from '@pebble/components/empty-state/empty-state';
import type { SegmentedOption } from '@pebble/components/segmented-control/segmented-option';
import { SegmentedControl } from '@pebble/components/segmented-control/segmented-control';
import { Stat } from '@pebble/components/stat/stat';
import type { UsageRow } from '@shared/ai/usage-row';
import { findAiPreset } from '@shared/ai/find-ai-preset';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { AiShell } from '../../components/ai-shell/ai-shell';
import { formatCost } from '../../services/format-cost';
import { partLabels } from '../../../../shared/parts/part-labels';

/**
 * Tokens in and out per day, provider, model and agent, and what they cost: as the provider
 * reported it, or estimated from list prices and marked as an estimate.
 */
@Component({
  selector: 'app-usage-page',
  imports: [AiShell, Card, DecimalPipe, EmptyState, SegmentedControl, Stat],
  templateUrl: './usage-page.html',
  styleUrl: './usage-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsagePage implements OnInit {
  protected readonly days: WritableSignal<string> = signal<string>('7');
  protected readonly rows: WritableSignal<ReadonlyArray<UsageRow>> = signal<ReadonlyArray<UsageRow>>([]);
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

  public constructor(private readonly bridge: OrbitBridge) {}

  public ngOnInit(): void {
    void this.reload();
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

  private async reload(): Promise<void> {
    this.rows.set(await this.bridge.ai.getUsage({ days: Number(this.days()) }));
  }
}
